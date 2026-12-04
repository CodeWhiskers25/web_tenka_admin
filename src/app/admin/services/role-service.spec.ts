import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { RoleService } from './role-service';
import { Company } from '../interfaces/company.interface';
import { environment } from '../../../environments/environment';
import { provideCompanyContextTesting } from '../../shared/testing/provide-company-context-testing';

describe('RoleService', () => {
  const companyId = 7;
  const roleUrl = `${environment.baseUrl}/role`;
  const userRolesUrl = (userId: number) => `${environment.baseUrl}/auth/${userId}/roles`;
  let service: RoleService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: provideCompanyContextTesting(signal<Company | null>({ id: companyId } as Company)),
    });
    service = TestBed.inject(RoleService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getRoles usa GET /role con page, limit y companyId', () => {
    service.getRoles(2, 25).subscribe();

    const req = httpMock.expectOne((r) => r.url === roleUrl);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('25');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    req.flush({});
  });

  it('getRole usa GET /role/:id con companyId', () => {
    service.getRole(4).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${roleUrl}/4`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    req.flush({});
  });

  it('createRole usa POST /role con companyId en la query y sin companyId en el body', () => {
    const body = { name: 'Cajero', level: 3, description: 'Atiende caja' };
    service.createRole(body).subscribe();

    const req = httpMock.expectOne((r) => r.url === roleUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    expect(req.request.body).toEqual(body);
    expect('companyId' in req.request.body).toBeFalse();
    req.flush({});
  });

  it('updateRole usa PUT /role/:id con companyId en la query y sin companyId en el body', () => {
    const body = { name: 'Supervisor' };
    service.updateRole(4, body).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${roleUrl}/4`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    expect(req.request.body).toEqual(body);
    expect('companyId' in req.request.body).toBeFalse();
    req.flush({});
  });

  it('deleteRole usa DELETE /role/:id con companyId', () => {
    service.deleteRole(4).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${roleUrl}/4`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.params.get('companyId')).toBe(String(companyId));
    req.flush(null);
  });

  it('assignRoles usa POST /auth/:userId/roles sin companyId', () => {
    const body = { roleIds: [1, 2] };
    service.assignRoles(9, body).subscribe();

    const req = httpMock.expectOne(userRolesUrl(9));
    expect(req.request.method).toBe('POST');
    expect(req.request.params.has('companyId')).toBeFalse();
    expect(req.request.body).toEqual(body);
    expect('companyId' in req.request.body).toBeFalse();
    req.flush({});
  });

  it('getUserRoles usa GET /auth/:userId/roles sin companyId', () => {
    service.getUserRoles(9).subscribe();

    const req = httpMock.expectOne(userRolesUrl(9));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('companyId')).toBeFalse();
    req.flush({});
  });

  it('usa la empresa activa vigente al momento de cada petición', () => {
    const activeCompany = signal<Company | null>({ id: 1 } as Company);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideCompanyContextTesting(activeCompany) });
    const localService = TestBed.inject(RoleService);
    const localMock = TestBed.inject(HttpTestingController);

    localService.getRole(1).subscribe();
    expect(localMock.expectOne((r) => r.url === `${roleUrl}/1`).request.params.get('companyId')).toBe('1');

    activeCompany.set({ id: 2 } as Company);
    localService.getRole(1).subscribe();
    expect(localMock.expectOne((r) => r.url === `${roleUrl}/1`).request.params.get('companyId')).toBe('2');
  });
});
