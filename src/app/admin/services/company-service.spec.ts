import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { CompanyService } from './company-service';
import { environment } from '../../../environments/environment';
import { Company } from '../interfaces/company.interface';
import { Branch } from '../interfaces/branch.interface';
import { Response } from '../interfaces/response.interface';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Crea una Company mínima válida con el id indicado. */
function makeCompany(id: number, name = `Compañía ${id}`): Company {
  return {
    id,
    parentId: null,
    document: `DOC-${id}`,
    name,
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl: null,
    isActive: true,
  };
}

/** Crea una Branch mínima válida con el id indicado. */
function makeBranch(id: number, name = `Sucursal ${id}`): Branch {
  return {
    id,
    parentId: 1,
    document: `DOC-${id}`,
    name,
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl: null,
    isActive: true,
  };
}

/** Respuesta paginada de sucursales. */
function makeBranchesResponse(branches: Branch[]): Response & { branches: Branch[] } {
  return {
    total: branches.length,
    page: 1,
    limit: 10,
    totalPages: branches.length ? 1 : 0,
    hasNextPage: false,
    branches,
  };
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('CompanyService', () => {
  let service: CompanyService;
  let httpMock: HttpTestingController;
  const baseUrl = environment.baseUrl;
  const companyUrl = (id: number) => `${baseUrl}/company/my_company/${id}`;
  const branchesUrl = (id: number) => `${baseUrl}/company/my_company/${id}/branches`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  // ── Creación ────────────────────────────────────────────────────────────

  it('debería crearse correctamente', () => {
    expect(service).toBeTruthy();
  });

  // ── Estado inicial ───────────────────────────────────────────────────────

  it('debería iniciar con activeCompany en null', () => {
    expect(service.activeCompany()).toBeNull();
  });

  it('debería iniciar con isLoadingActiveCompany en false', () => {
    expect(service.isLoadingActiveCompany()).toBeFalse();
  });

  it('debería iniciar con activeCompanyError en null', () => {
    expect(service.activeCompanyError()).toBeNull();
  });

  // ── selectCompany — estado de carga (R3.6) ───────────────────────────────

  it('selectCompany() debería activar isLoadingActiveCompany antes de recibir respuesta (R3.6)', () => {
    service.selectCompany(5);
    expect(service.isLoadingActiveCompany()).toBeTrue();
    httpMock.expectOne(companyUrl(5)).flush(makeCompany(5));
  });

  it('selectCompany() debería limpiar activeCompanyError al iniciar (R3.6)', () => {
    service.activeCompanyError.set('error previo');
    service.selectCompany(5);
    expect(service.activeCompanyError()).toBeNull();
    httpMock.expectOne(companyUrl(5)).flush(makeCompany(5));
  });

  it('selectCompany() debería desactivar isLoadingActiveCompany tras éxito (R3.6)', () => {
    service.selectCompany(5);
    httpMock.expectOne(companyUrl(5)).flush(makeCompany(5));
    expect(service.isLoadingActiveCompany()).toBeFalse();
  });

  it('selectCompany() debería desactivar isLoadingActiveCompany tras fallo (R3.6)', () => {
    service.selectCompany(5);
    httpMock
      .expectOne(companyUrl(5))
      .flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });
    expect(service.isLoadingActiveCompany()).toBeFalse();
  });

  // ── selectCompany — éxito ─────────────────────────────────────────────────

  it('selectCompany() exitoso debería setear activeCompany con la compañía recibida', () => {
    service.selectCompany(7);
    httpMock.expectOne(companyUrl(7)).flush(makeCompany(7, 'Nueva Activa'));
    expect(service.activeCompany()?.id).toBe(7);
    expect(service.activeCompany()?.name).toBe('Nueva Activa');
  });

  it('selectCompany() exitoso no debería fijar activeCompanyError', () => {
    service.selectCompany(7);
    httpMock.expectOne(companyUrl(7)).flush(makeCompany(7));
    expect(service.activeCompanyError()).toBeNull();
  });

  it('selectCompany() debería llamar a GET /company/my_company/{companyId}', () => {
    service.selectCompany(42);
    const req = httpMock.expectOne(companyUrl(42));
    expect(req.request.method).toBe('GET');
    req.flush(makeCompany(42));
  });

  // ── selectCompany — fallo preserva la activa previa (R3.7) ────────────────

  it('selectCompany() con error debería preservar la activeCompany previa (R3.7)', () => {
    const previous = makeCompany(1, 'Original');
    service.activeCompany.set(previous);

    service.selectCompany(99);
    httpMock
      .expectOne(companyUrl(99))
      .flush({ message: 'Server Error' }, { status: 500, statusText: 'Internal Server Error' });

    expect(service.activeCompany()).toBe(previous);
    expect(service.activeCompany()?.id).toBe(1);
  });

  it('selectCompany() con error debería fijar activeCompanyError con mensaje en español (R3.7)', () => {
    service.activeCompany.set(makeCompany(1));

    service.selectCompany(99);
    httpMock
      .expectOne(companyUrl(99))
      .flush({ message: 'fail' }, { status: 500, statusText: 'Internal Server Error' });

    expect(service.activeCompanyError()).toBe('No se pudo cambiar la compañía activa.');
  });

  // ── getBranches — URL correcta (R2.3) ─────────────────────────────────────

  it('getBranches() debería llamar a /company/my_company/{companyId}/branches (R2.3)', () => {
    service.getBranches(10).subscribe();
    const req = httpMock.expectOne((r) => r.url === branchesUrl(10));
    expect(req.request.method).toBe('GET');
    req.flush(makeBranchesResponse([makeBranch(2)]));
  });

  it('getBranches() debería devolver las sucursales recibidas', () => {
    let result: (Response & { branches: Branch[] }) | undefined;
    service.getBranches(10).subscribe((r) => (result = r));
    httpMock
      .expectOne((r) => r.url === branchesUrl(10))
      .flush(makeBranchesResponse([makeBranch(2), makeBranch(3)]));

    expect(result?.branches.length).toBe(2);
    expect(result?.branches.map((b) => b.id)).toEqual([2, 3]);
  });

  it('getBranches() con error HTTP debería devolver lista vacía (catchError silenciado)', () => {
    let result: (Response & { branches: Branch[] }) | undefined;
    service.getBranches(10).subscribe((r) => (result = r));
    httpMock
      .expectOne((r) => r.url === branchesUrl(10))
      .flush({ message: 'fail' }, { status: 500, statusText: 'Internal Server Error' });

    expect(result?.branches).toEqual([]);
    expect(result?.total).toBe(0);
  });
});
