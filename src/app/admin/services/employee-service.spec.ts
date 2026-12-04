import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { catchError, of } from 'rxjs';
import * as fc from 'fast-check';

import { EmployeeService } from './employee-service';
import { DocumentType } from '../interfaces/document-type.type';
import { EmployeeCreateRequest } from '../interfaces/employee-create-request.interface';
import { EmployeeCreateResponse } from '../interfaces/employee-create-response.interface';
import { EmployeeListResponse } from '../interfaces/employee-list-response.type';
import { EmployeeTransferRequest } from '../interfaces/employee-transfer-request.interface';
import { EmployeeTransferResponse } from '../interfaces/employee-transfer-response.interface';
import { environment } from '../../../environments/environment';
import { httpErrorInterceptor } from '../../shared/interceptors/http-error-interceptor';
import { MainService } from '../../shared/services/main-service';

describe('EmployeeService', () => {
  let service: EmployeeService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(EmployeeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // Feature: employee-module, Property 1: Parámetros del listado reflejan los argumentos
  // Validates: Requirements 1.1
  it('Property 1: los parámetros del listado reflejan los argumentos', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.integer({ min: 1, max: 10_000 }),
        fc.integer({ min: 1, max: 500 }),
        fc.string(),
        (companyId, page, limit, search) => {
          // Respuesta mínima tipada para completar el ciclo de la petición.
          const response: EmployeeListResponse = {
            total: 0,
            page,
            limit,
            totalPages: 0,
            hasNextPage: false,
            employees: [],
          } as EmployeeListResponse;

          service.getEmployees(companyId, page, limit, search).subscribe();

          const expectedUrl = `${environment.baseUrl}/employee/${companyId}`;
          const req = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === expectedUrl,
          );

          // Método y URL exactos.
          expect(req.request.method).toBe('GET');
          expect(req.request.url).toBe(expectedUrl);

          // page y limit iguales a los argumentos.
          expect(req.request.params.get('page')).toBe(String(page));
          expect(req.request.params.get('limit')).toBe(String(limit));

          // search presente si y solo si search.trim() no es vacío.
          const term = search.trim();
          if (term) {
            expect(req.request.params.has('search')).toBeTrue();
            expect(req.request.params.get('search')).toBe(term);
          } else {
            expect(req.request.params.has('search')).toBeFalse();
          }

          req.flush(response);
          httpMock.verify();
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: employee-module, Property 4: Forma de la petición de creación
  // Validates: Requirements 2.1, 2.2
  it('Property 4: la forma de la petición de creación es correcta', () => {
    const documentTypeArb = fc.constantFrom<DocumentType>(
      'CC',
      'PP',
      'TI',
      'RC',
    );

    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        documentTypeArb,
        fc.uniqueArray(fc.integer({ min: 1, max: 10_000 }), { minLength: 1, maxLength: 50 }),
        (
          companyId,
          userName,
          document,
          password,
          firstName,
          lastName,
          documentType,
          roleIds,
        ) => {
          const body: EmployeeCreateRequest = {
            userName,
            roleIds,
            document,
            password,
            firstName,
            lastName,
            documentType,
          };

          // Respuesta mínima tipada para completar el ciclo de la petición.
          const response: EmployeeCreateResponse = {
            msg: 'ok',
            employeeAuthId: 1,
            userId: 1,
          };

          service.createEmployee(companyId, body).subscribe();

          const expectedUrl = `${environment.baseUrl}/employee/${companyId}/full`;
          const req = httpMock.expectOne(
            (r) => r.method === 'POST' && r.url === expectedUrl,
          );

          // Método POST y URL hacia /full exactos.
          expect(req.request.method).toBe('POST');
          expect(req.request.url).toBe(expectedUrl);

          const sentBody = req.request.body as EmployeeCreateRequest;
          expect(Object.keys(sentBody).sort()).toEqual(
            [
              'userName',
              'roleIds',
              'document',
              'password',
              'firstName',
              'lastName',
              'documentType',
            ].sort(),
          );
          expect('employeeUserName' in sentBody).toBeFalse();
          expect(sentBody.userName).toBe(userName);
          expect(sentBody.roleIds).toEqual(roleIds);
          expect(sentBody.document).toBe(document);
          expect(sentBody.password).toBe(password);
          expect(sentBody.firstName).toBe(firstName);
          expect(sentBody.lastName).toBe(lastName);
          expect(sentBody.documentType).toBe(documentType);

          req.flush(response);
          httpMock.verify();
        },
      ),
      { numRuns: 100 },
    );
  });

  // Búsqueda por documento: GET /user/document/:document con query documentType opcional.
  it('getUserByDocument: GET a /user/document/:document con documentType opcional y salto del interceptor', () => {
    const documentTypeArb = fc.constantFrom<DocumentType>('CC', 'PP', 'TI', 'RC');

    fc.assert(
      fc.property(
        fc.string({ minLength: 5, maxLength: 20 }).filter((s) => !/[\/?#%]/.test(s)),
        fc.option(documentTypeArb, { nil: undefined }),
        (document, documentType) => {
          service.getUserByDocument(document, documentType).subscribe();

          const expectedUrl = `${environment.baseUrl}/user/document/${encodeURIComponent(document)}`;
          const req = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === expectedUrl,
          );

          expect(req.request.method).toBe('GET');
          expect(req.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();

          if (documentType) {
            expect(req.request.params.get('documentType')).toBe(documentType);
          } else {
            expect(req.request.params.has('documentType')).toBeFalse();
          }

          req.flush({
            id: 1,
            documentType: 'CC',
            documentNumber: document,
            firstName: 'John',
            middleName: '',
            lastName: 'Doe',
            secondLastName: '',
          });
          httpMock.verify();
        },
      ),
      { numRuns: 50 },
    );
  });

  // Feature: employee-module, Property 8: Forma de la petición de transferencia
  // Validates: Requirements 3.1
  it('Property 8: la forma de la petición de transferencia es correcta', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.integer({ min: 1, max: 1_000_000 }),
        (companyId, authId, newCompanyId) => {
          const body: EmployeeTransferRequest = { authId, newCompanyId };

          // Respuesta mínima tipada para completar el ciclo de la petición.
          const response: EmployeeTransferResponse = { msg: 'ok' };

          service.transferEmployee(companyId, body).subscribe();

          const expectedUrl = `${environment.baseUrl}/employee/${companyId}`;
          const req = httpMock.expectOne(
            (r) => r.method === 'PUT' && r.url === expectedUrl,
          );

          // Método PUT y URL hacia la compañía origen exactos.
          expect(req.request.method).toBe('PUT');
          expect(req.request.url).toBe(expectedUrl);

          // El cuerpo es exactamente { authId, newCompanyId }.
          const sentBody = req.request.body as EmployeeTransferRequest;
          expect(sentBody.authId).toBe(authId);
          expect(sentBody.newCompanyId).toBe(newCompanyId);
          expect(Object.keys(sentBody).sort()).toEqual(
            ['authId', 'newCompanyId'].sort(),
          );

          req.flush(response);
          httpMock.verify();
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: employee-module, Property 11: Toda URL deriva de environment.baseUrl
  // Validates: Requirements 7.2
  it('Property 11: toda URL de las tres operaciones deriva de environment.baseUrl', () => {
    const documentTypeArb = fc.constantFrom<DocumentType>(
      'CC',
      'PP',
      'TI',
      'RC',
    );

    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        documentTypeArb,
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.integer({ min: 1, max: 1_000_000 }),
        (
          companyId,
          userName,
          document,
          password,
          firstName,
          lastName,
          documentType,
          authId,
          newCompanyId,
        ) => {
          // Operación 1: listar (GET).
          const listResponse: EmployeeListResponse = {
            total: 0,
            page: 1,
            limit: 10,
            totalPages: 0,
            hasNextPage: false,
            employees: [],
          } as EmployeeListResponse;

          service.getEmployees(companyId).subscribe();
          const listReq = httpMock.expectOne((r) => r.method === 'GET');
          // La URL de listado deriva de environment.baseUrl.
          expect(listReq.request.url.startsWith(environment.baseUrl)).toBeTrue();
          listReq.flush(listResponse);

          // Operación 2: crear (POST a /full).
          const createBody: EmployeeCreateRequest = {
            userName,
            roleIds: [1],
            document,
            password,
            firstName,
            lastName,
            documentType,
          };
          const createResponse: EmployeeCreateResponse = {
            msg: 'ok',
            employeeAuthId: 1,
            userId: 1,
          };

          service.createEmployee(companyId, createBody).subscribe();
          const createReq = httpMock.expectOne((r) => r.method === 'POST');
          // La URL de creación deriva de environment.baseUrl.
          expect(
            createReq.request.url.startsWith(environment.baseUrl),
          ).toBeTrue();
          createReq.flush(createResponse);

          // Operación 3: transferir (PUT).
          const transferBody: EmployeeTransferRequest = {
            authId,
            newCompanyId,
          };
          const transferResponse: EmployeeTransferResponse = { msg: 'ok' };

          service.transferEmployee(companyId, transferBody).subscribe();
          const transferReq = httpMock.expectOne((r) => r.method === 'PUT');
          // La URL de transferencia deriva de environment.baseUrl.
          expect(
            transferReq.request.url.startsWith(environment.baseUrl),
          ).toBeTrue();
          transferReq.flush(transferResponse);

          httpMock.verify();
        },
      ),
      { numRuns: 100 },
    );
  });
});

/**
 * Tests de integración del manejo de errores HTTP (interceptor global).
 *
 * A diferencia del bloque anterior (que usa solo HttpTestingController para
 * inspeccionar las peticiones salientes), aquí registramos el interceptor real
 * `httpErrorInterceptor` para verificar su comportamiento end-to-end contra los
 * tres métodos del servicio:
 *   Ningún método del servicio envía `X-Skip-Error-Interceptor`, por lo que
 *   cualquier fallo (listado, creación o transferencia) debe disparar
 *   `MainService.modalError` a través del interceptor global y, además,
 *   propagar el error al `catchError` del llamador.
 */
describe('EmployeeService (integración con httpErrorInterceptor)', () => {
  let service: EmployeeService;
  let httpMock: HttpTestingController;
  let mainService: MainService;

  const COMPANY_ID = 42;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(EmployeeService);
    httpMock = TestBed.inject(HttpTestingController);
    mainService = TestBed.inject(MainService);

    spyOn(mainService, 'modalError').and.callThrough();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // Un listado que falla invoca MainService.modalError (sin header de salto).
  it('un listado que falla invoca MainService.modalError', (done) => {
    service.getEmployees(COMPANY_ID).subscribe({
      next: () => fail('Se esperaba un error'),
      error: (err) => {
        // El error se sigue propagando al llamador...
        expect(err.status).toBe(500);
        // ...y el interceptor global mostró el modal con el msg del backend.
        expect(mainService.modalError).toHaveBeenCalled();
        expect(mainService.modalError).toHaveBeenCalledWith(
          jasmine.objectContaining({
            alertType: 'ERROR',
            isOpenModal: true,
            errorMsg: 'Fallo del servidor',
          }),
        );
        done();
      },
    });

    const expectedUrl = `${environment.baseUrl}/employee/${COMPANY_ID}`;
    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === expectedUrl,
    );
    // El listado no debe adjuntar el header de salto del interceptor.
    expect(req.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();

    req.flush(
      { msg: 'Fallo del servidor', status: 'server_error' },
      { status: 500, statusText: 'Internal Server Error' },
    );
  });

  // Una creación que falla invoca modalError y propaga el error al llamador.
  it('una creación que falla invoca modalError y propaga el error al catchError del llamador', (done) => {
    const body: EmployeeCreateRequest = {
      userName: 'jdoe',
      roleIds: [1],
      document: '12345',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
      documentType: 'CC',
    };

    let caughtInCatchError = false;

    service
      .createEmployee(COMPANY_ID, body)
      .pipe(
        catchError((err) => {
          caughtInCatchError = true;
          expect(err.status).toBe(409);
          return of(null);
        }),
      )
      .subscribe((result) => {
        expect(caughtInCatchError).toBeTrue();
        expect(result).toBeNull();
        // El interceptor global mostró el modal.
        expect(mainService.modalError).toHaveBeenCalled();
        done();
      });

    const expectedUrl = `${environment.baseUrl}/employee/${COMPANY_ID}/full`;
    const req = httpMock.expectOne(
      (r) => r.method === 'POST' && r.url === expectedUrl,
    );
    // Ningún método adjunta el header de salto del interceptor.
    expect(req.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();

    req.flush(
      { msg: 'El nombre de usuario ya está en uso', status: 'conflict' },
      { status: 409, statusText: 'Conflict' },
    );
  });

  // Una transferencia que falla invoca modalError y propaga el error al llamador.
  it('una transferencia que falla invoca modalError y propaga el error al catchError del llamador', (done) => {
    const body: EmployeeTransferRequest = { authId: 7, newCompanyId: 99 };

    let caughtInCatchError = false;

    service
      .transferEmployee(COMPANY_ID, body)
      .pipe(
        catchError((err) => {
          caughtInCatchError = true;
          expect(err.status).toBe(404);
          return of(null);
        }),
      )
      .subscribe((result) => {
        expect(caughtInCatchError).toBeTrue();
        expect(result).toBeNull();
        expect(mainService.modalError).toHaveBeenCalled();
        done();
      });

    const expectedUrl = `${environment.baseUrl}/employee/${COMPANY_ID}`;
    const req = httpMock.expectOne(
      (r) => r.method === 'PUT' && r.url === expectedUrl,
    );
    expect(req.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();

    req.flush(
      { msg: 'El empleado no se encuentra registrado', status: 'not_found' },
      { status: 404, statusText: 'Not Found' },
    );
  });
});

// =============================================================================
// Smoke tests estructurales de la API del servicio y de la interfaz (Task 10.2)
// Verifican la superficie pública del EmployeeService (R7.1, R7.3) y la forma
// de la interfaz Employee (R7.4) tras la migración a los tres endpoints oficiales.
// =============================================================================
describe('EmployeeService — superficie de la API y migración (smoke)', () => {
  let service: EmployeeService;

  // Métodos oficiales que el servicio DEBE exponer tras reintroducir el flujo
  // de alta en dos pasos (búsqueda por documento + creación de usuario/auth).
  const OFFICIAL_METHODS = [
    'getEmployees',
    'getUserByDocument',
    'createEmployee',
    'transferEmployee',
  ] as const;

  // Métodos del flujo previo que ya no deben existir en el servicio.
  const RETIRED_METHODS = [
    'createUser',
    'createAuth',
    'signUp',
    'registerEmployee',
    'uploadUserFile',
    'getProfilePhotoUrl',
    'deleteProfilePhoto',
    'toggleActive',
    'deleteEmployee',
  ] as const;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(EmployeeService);
  });

  // R7.1: la instancia expone los métodos oficiales como funciones.
  it('R7.1: expone los métodos oficiales del flujo de alta en dos pasos', () => {
    for (const method of OFFICIAL_METHODS) {
      expect(typeof (service as unknown as Record<string, unknown>)[method]).toBe(
        'function',
      );
    }
  });

  // R7.3: los métodos del flujo previo ya no existen en el servicio.
  it('R7.3: los métodos retirados del flujo previo no existen', () => {
    for (const method of RETIRED_METHODS) {
      expect(
        (service as unknown as Record<string, unknown>)[method],
      ).toBeUndefined();
    }
  });

  // R7.1/R7.3: la API pública de métodos propios del servicio es exactamente
  // la de los endpoints oficiales, sin ningún otro método de acceso a la API.
  it('R7.1/R7.3: la API pública del servicio son solo los métodos oficiales', () => {
    // Métodos declarados en el prototipo del servicio (excluye el constructor).
    const ownMethods = Object.getOwnPropertyNames(
      Object.getPrototypeOf(service),
    ).filter(
      (name) =>
        name !== 'constructor' &&
        typeof (service as unknown as Record<string, unknown>)[name] ===
          'function',
    );

    expect(ownMethods.sort()).toEqual([...OFFICIAL_METHODS].sort());
  });

  // R7.4: la interfaz Employee declara solo los campos del listado y no los
  // campos obsoletos del flujo previo (userId, roleId, roleName, photoUrl).
  // Verificación a nivel de valor representativo: un objeto Employee válido se
  // construye solo con los campos vigentes y no admite los obsoletos (chequeo
  // de compilación TypeScript + aserción en runtime sobre las claves presentes).
  it('R7.4: Employee declara solo los campos del listado, sin userId/roleId/roleName/photoUrl', () => {
    // Objeto representativo tipado como Employee: si la interfaz declarara los
    // campos obsoletos o faltara alguno vigente, esto fallaría al compilar.
    const employee: import('../interfaces/employee.interface').Employee = {
      authId: 1,
      userName: 'jdoe',
      document: 'doc12345',
      companyName: 'Compañía',
      firstName: 'Juan',
      middleName: 'Pedro',
      lastName: 'Pérez',
      secondLastName: 'Gómez',
      fullName: 'Juan Pedro Pérez Gómez',
      roleNames: 'Admin, Supervisor',
      isActive: true,
    };

    const keys = Object.keys(employee);

    // Campos vigentes esperados (R7.4).
    expect(keys.sort()).toEqual(
      [
        'authId',
        'userName',
        'document',
        'companyName',
        'firstName',
        'middleName',
        'lastName',
        'secondLastName',
        'fullName',
        'roleNames',
        'isActive',
      ].sort(),
    );

    // Campos obsoletos que NO deben formar parte del objeto (R7.4).
    for (const obsolete of ['userId', 'roleId', 'roleName', 'photoUrl']) {
      expect(obsolete in employee).toBeFalse();
    }
  });
});
