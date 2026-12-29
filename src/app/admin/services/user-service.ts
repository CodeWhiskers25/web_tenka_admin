import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, Signal, signal } from '@angular/core';

import { Permission } from '../interfaces/permission.interface';
import { PermissionItem } from '../interfaces/permission-item.interface';
import { environment } from '../../../environments/environment';
import { PermissionMapper } from '../mappers/permission.mapper';
import { User } from '../interfaces/user.interface';
import { Observable } from 'rxjs';
import { Auth } from '../interfaces/auth.interface';
import { UserProfileRole } from '../interfaces/user-profile-role.interface';
import { Role } from '../interfaces/role.interface';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  profile = signal<User | null>(null);
  permissions = signal<Permission[]>([]);
  userRoles = signal<UserProfileRole[]>([]);
  userLevel = signal<number | null>(null);
  userName = signal<string | null>(null);
  isLoadingPermissions = signal<boolean>(false);

  profileLoaded = signal<boolean>(false);

  private profileRequested = false;

  hasPermission(module: string, permission: string): Signal<boolean> {
    return computed(() =>
      (this.permissions()
      .find(permission => permission.module === module)?.type ?? [])
      .some(t => t.includes(permission))
    );
  }

  ensureProfileLoaded(): void {
    if (this.profileRequested) return;
    this.getProfile();
  }

  resetProfile(): void {
    this.profileRequested = false;
    this.profileLoaded.set(false);
    this.profile.set(null);
    this.permissions.set([]);
    this.userRoles.set([]);
    this.userLevel.set(null);
    this.userName.set(null);
    this.isLoadingPermissions.set(false);
  }

  getProfile(): void {
    this.profileRequested = true;
    this.isLoadingPermissions.set(true);
    this.http.get<Auth & {companyId?:number, level?: number | null, userInfo: User, roles: UserProfileRole[]}>(`${this.baseUrl}/user/profile`)
    .subscribe({
      next: (resp) => {
        const allPermissions = (resp.roles ?? []).flatMap(role => role.permissions ?? []);
        this.permissions.set(PermissionMapper.mapPermissionItemToPermissionArray(allPermissions));
        this.userRoles.set(resp.roles ?? []);
        this.userLevel.set(resp.level ?? null);
        this.userName.set(resp.userName ?? null);
        this.profile.set({ ...resp.userInfo, companyId: resp.companyId });
        this.isLoadingPermissions.set(false);
        this.profileLoaded.set(true);
      },
      error: ({error}) => {
        this.isLoadingPermissions.set(false);
        this.profileLoaded.set(true);
      }
    });
  }

  createUser(body: User): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/api/user/`, body);
  }

  isRoleAssignable(role: Role): boolean {
    const level = this.userLevel();
    return level != null && role.level >= 2 && role.level > level;
  }
}
