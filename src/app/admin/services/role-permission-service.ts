import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { companyContextOptions } from '../../shared/utils/company-context-options.util';
import { RolePermission } from '../interfaces/role-permission.interface';
import { RolePermissionRequest } from '../interfaces/role-permission-request.interface';

@Injectable({
  providedIn: 'root',
})
export class RolePermissionService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getPermissions(roleId: number): Observable<RolePermission[]> {
    return this.http.get<RolePermission[]>(this.permissionUrl(roleId), companyContextOptions());
  }

  getPermission(roleId: number, id: number): Observable<RolePermission> {
    return this.http.get<RolePermission>(`${this.permissionUrl(roleId)}/${id}`, companyContextOptions());
  }

  create(roleId: number, body: RolePermissionRequest): Observable<RolePermission> {
    return this.http.post<RolePermission>(this.permissionUrl(roleId), body, companyContextOptions());
  }

  update(roleId: number, id: number, body: RolePermissionRequest): Observable<RolePermission> {
    return this.http.put<RolePermission>(`${this.permissionUrl(roleId)}/${id}`, body, companyContextOptions());
  }

  delete(roleId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.permissionUrl(roleId)}/${id}`, companyContextOptions());
  }

  private permissionUrl(roleId: number): string {
    return `${this.baseUrl}/role/${roleId}/permission`;
  }
}
