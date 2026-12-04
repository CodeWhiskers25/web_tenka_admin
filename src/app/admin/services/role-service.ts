import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { companyContextOptions } from '../../shared/utils/company-context-options.util';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { Role } from '../interfaces/role.interface';
import { RoleListResponse } from '../interfaces/role-list-response.interface';
import { RoleCreateRequest } from '../interfaces/role-create-request.interface';
import { RoleUpdateRequest } from '../interfaces/role-update-request.interface';
import { RoleAssignmentRequest } from '../interfaces/role-assignment-request.interface';
import { RoleAssignmentResponse } from '../interfaces/role-assignment-response.interface';
import { UserRolesResponse } from '../interfaces/user-roles-response.interface';


@Injectable({
  providedIn: 'root',
})
export class RoleService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getRoles(page = 1, limit = 10): Observable<RoleListResponse> {
    const params = buildPagedParams(page, limit);

    return this.http.get<RoleListResponse>(`${this.baseUrl}/role`, { params, ...companyContextOptions() });
  }

  getRole(id: number): Observable<Role> {
    return this.http.get<Role>(`${this.baseUrl}/role/${id}`, companyContextOptions());
  }

  createRole(body: RoleCreateRequest): Observable<Role> {
    return this.http.post<Role>(`${this.baseUrl}/role`, body, companyContextOptions());
  }

  updateRole(id: number, body: RoleUpdateRequest): Observable<Role> {
    return this.http.put<Role>(`${this.baseUrl}/role/${id}`, body, companyContextOptions());
  }

  deleteRole(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/role/${id}`, companyContextOptions());
  }

  assignRoles(userId: number, body: RoleAssignmentRequest): Observable<RoleAssignmentResponse> {
    return this.http.post<RoleAssignmentResponse>(
      `${this.baseUrl}/auth/${userId}/roles`,
      body,
    );
  }

  getUserRoles(userId: number): Observable<UserRolesResponse> {
    return this.http.get<UserRolesResponse>(`${this.baseUrl}/auth/${userId}/roles`);
  }
}
