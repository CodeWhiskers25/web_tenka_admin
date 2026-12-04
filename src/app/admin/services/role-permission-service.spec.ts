import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { RolePermissionService } from './role-permission-service';
import { Company } from '../interfaces/company.interface';
import { RolePermissionRequest } from '../interfaces/role-permission-request.interface';
import { environment } from '../../../environments/environment';
import { provideCompanyContextTesting } from '../../shared/testing/provide-company-context-testing';

describe('RolePermissionService', () => {
  const companyId = 7;
  const roleId = 5;
  const permissionId = 9;
  const url = `${environment.baseUrl}/role/${roleId}/permission`;
  const body: RolePermissionRequest = {
    moduleId: 3,
    permissionType: 'CRUD',
    description: 'Acceso total',
  };
  let service: RolePermissionService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: provideCompanyContextTesting(signal<Company | null>({ id: companyId } as Company)),
    });
    service = TestBed.inject(RolePermissionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getPermissions usa GET /role/:roleId/permission con companyId', () => {
    service.getPermissions(roleId).subscribe();

    const req = httpMock.expectOne((r) => r.url === url);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    req.flush([]);
  });

  it('getPermission usa GET /role/:roleId/permission/:id con companyId', () => {
    service.getPermission(roleId, permissionId).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${url}/${permissionId}`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    req.flush({});
  });

  it('create usa POST con companyId en la query y sin companyId en el body', () => {
    service.create(roleId, body).subscribe();

    const req = httpMock.expectOne((r) => r.url === url);
    expect(req.request.method).toBe('POST');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    expect(req.request.body).toEqual(body);
    expect('companyId' in req.request.body).toBeFalse();
    req.flush({});
  });

  it('update usa PUT con companyId en la query y sin companyId en el body', () => {
    service.update(roleId, permissionId, body).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${url}/${permissionId}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    expect(req.request.body).toEqual(body);
    expect('companyId' in req.request.body).toBeFalse();
    req.flush({});
  });

  it('delete usa DELETE con companyId', () => {
    service.delete(roleId, permissionId).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${url}/${permissionId}`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    req.flush(null);
  });

  it('mantiene la ruta singular /role/:roleId/permission y no envía X-Skip-Error-Interceptor', () => {
    service.getPermissions(roleId).subscribe();
    service.create(roleId, body).subscribe();
    service.update(roleId, permissionId, body).subscribe();
    service.delete(roleId, permissionId).subscribe();

    const requests = httpMock.match(() => true);
    expect(requests.map((r) => r.request.url)).toEqual([
      url,
      url,
      `${url}/${permissionId}`,
      `${url}/${permissionId}`,
    ]);
    requests.forEach((r) => {
      expect(r.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();
      r.flush(null);
    });
  });
});
