import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import * as fc from 'fast-check';

import { AuthService } from './auth-service';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  const baseUrl = environment.baseUrl;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('debería crearse correctamente', () => {
    expect(service).toBeTruthy();
  });

  it('login() llama a POST /auth/login con el body correcto', (done) => {
    service.login('testUser', 'testPass').subscribe(() => done());

    const req = httpMock.expectOne(`${baseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ userName: 'testUser', password: 'testPass' });
    req.flush({ token: 'fake-token', msg: 'ok' });
  });

  it('logout() llama a POST /auth/logout', (done) => {
    service.logout().subscribe(() => done());

    const req = httpMock.expectOne(`${baseUrl}/auth/logout`);
    expect(req.request.method).toBe('POST');
    req.flush(null);
  });

  it('logout() exitoso elimina el token y emite true', (done) => {
    localStorage.setItem('token', 'token-previo');

    service.logout().subscribe((result) => {
      expect(result).toBe(true);
      expect(localStorage.getItem('token')).toBeNull();
      done();
    });

    const req = httpMock.expectOne(`${baseUrl}/auth/logout`);
    req.flush(null);
  });

  it('getProfile() llama a GET /user/profile', (done) => {
    service.getProfile().subscribe(() => done());

    const req = httpMock.expectOne(`${baseUrl}/user/profile`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 1, userName: 'testUser', companyId: 10 });
  });

  it('getProfile() con respuesta sin campos requeridos lanza error', (done) => {
    service.getProfile().subscribe({
      next: () => {
        fail('Se esperaba un error pero el observable emitió un valor');
        done();
      },
      error: (err: Error) => {
        expect(err.message).toBe('Perfil incompleto: faltan campos requeridos');
        done();
      },
    });

    const req = httpMock.expectOne(`${baseUrl}/user/profile`);
    req.flush({});
  });

  it('clearToken() pone el token a null y borra localStorage', () => {
    localStorage.setItem('token', 'token-a-borrar');

    service.clearToken();

    expect(localStorage.getItem('token')).toBeNull();
  });

  it('no debe modificar el token previo en localStorage cuando login falla con cualquier error HTTP', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 400, max: 599 }),
        fc.string({ minLength: 1 }),
        (statusCode, previousToken) => {
          localStorage.setItem('token', previousToken);

          let emittedValue: boolean | undefined;
          service.login('user', 'pass').subscribe((result) => {
            emittedValue = result;
          });

          const req = httpMock.expectOne(`${baseUrl}/auth/login`);
          req.flush({ msg: 'error' }, { status: statusCode, statusText: 'Error' });

          expect(emittedValue).toBe(false);
          expect(localStorage.getItem('token')).toBe(previousToken);

          httpMock.verify();
          localStorage.clear();
        }
      ),
      { numRuns: 100 }
    );
  });

  it('debe almacenar cualquier token recibido en localStorage', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (token) => {
        localStorage.clear();

        let emittedValue: boolean | undefined;
        service.login('user', 'pass').subscribe((result) => {
          emittedValue = result;
        });

        const req = httpMock.expectOne(`${baseUrl}/auth/login`);
        req.flush({ token, msg: 'ok' });

        expect(emittedValue).toBe(true);
        expect(localStorage.getItem('token')).toBe(token);

        httpMock.verify();
      }),
      { numRuns: 100 }
    );
  });

  it('no debe realizar ninguna petición HTTP y debe emitir false cuando password y newPassword son iguales', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (p) => {
        let emittedValue: boolean | undefined;
        service.changePassword(p, p).subscribe((result) => {
          emittedValue = result;
        });

        httpMock.expectNone(`${baseUrl}/auth/change-password`);

        expect(emittedValue).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it('debe almacenar en localStorage cualquier token no vacío recibido tras cambio de contraseña exitoso', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        (token, password, newPasswordBase) => {
          const newPassword = newPasswordBase === password ? newPasswordBase + '_nuevo' : newPasswordBase;

          localStorage.clear();

          let emittedValue: boolean | undefined;
          service.changePassword(password, newPassword).subscribe((result) => {
            emittedValue = result;
          });

          const req = httpMock.expectOne(`${baseUrl}/auth/change-password`);
          expect(req.request.method).toBe('POST');
          req.flush({ token });

          expect(emittedValue).toBe(true);
          expect(localStorage.getItem('token')).toBe(token);

          httpMock.verify();
          localStorage.clear();
        }
      ),
      { numRuns: 100 }
    );
  });

  it('no debe modificar el token previo en localStorage cuando changePassword falla con cualquier error HTTP', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 400, max: 599 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        (statusCode, previousToken, password, newPasswordBase) => {
          const newPassword = newPasswordBase === password ? newPasswordBase + '_nuevo' : newPasswordBase;

          localStorage.setItem('token', previousToken);

          let emittedValue: boolean | undefined;
          service.changePassword(password, newPassword).subscribe((result) => {
            emittedValue = result;
          });

          const req = httpMock.expectOne(`${baseUrl}/auth/change-password`);
          req.flush('Error', { status: statusCode, statusText: 'Error' });

          expect(emittedValue).toBe(false);
          expect(localStorage.getItem('token')).toBe(previousToken);

          httpMock.verify();
          localStorage.clear();
        }
      ),
      { numRuns: 100 }
    );
  });

  it('debe emitir un perfil con los campos id, userName y companyId iguales a los de la respuesta del servidor', () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.oneof(fc.integer(), fc.string()),
          userName: fc.string({ minLength: 1 }),
          companyId: fc.oneof(fc.integer(), fc.string()),
        }),
        (mockProfile) => {
          let emittedProfile: { id: unknown; userName: unknown; companyId: unknown } | undefined;

          service.getProfile().subscribe((profile) => {
            emittedProfile = profile;
          });

          const req = httpMock.expectOne(`${baseUrl}/user/profile`);
          expect(req.request.method).toBe('GET');
          req.flush(mockProfile);

          expect(emittedProfile).toBeDefined();
          expect(emittedProfile!.id).toEqual(mockProfile.id);
          expect(emittedProfile!.userName).toEqual(mockProfile.userName);
          expect(emittedProfile!.companyId).toEqual(mockProfile.companyId);

          httpMock.verify();
        }
      ),
      { numRuns: 100 }
    );
  });

  it('debe eliminar el token de localStorage tanto en éxito como en error', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        fc.boolean(),
        fc.integer({ min: 400, max: 599 }),
        (prevToken, simulateSuccess, errorStatus) => {
          localStorage.setItem('token', prevToken);

          let emitted: boolean | undefined;
          service.logout().subscribe(val => (emitted = val));

          if (simulateSuccess) {
            const req = httpMock.expectOne(`${baseUrl}/auth/logout`);
            req.flush(null);
            expect(emitted).toBe(true);
          } else {
            const req = httpMock.expectOne(`${baseUrl}/auth/logout`);
            req.flush({ msg: 'error', status: 'error' }, { status: errorStatus, statusText: 'Error' });
            expect(emitted).toBe(false);
          }

          expect(localStorage.getItem('token')).toBeNull();

          localStorage.clear();
          httpMock.verify();
        }
      ),
      { numRuns: 100 }
    );
  });
});
