import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import * as fc from 'fast-check';

import { httpErrorInterceptor } from './http-error-interceptor';
import { MainService } from '../services/main-service';
import { AuthService } from '../../auth/services/auth-service';
import ErrorResponseEnum from '../modules/enums/error-response-enum';
import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { ERROR_FALLBACK_MESSAGE } from '../tokens/error-fallback-message.token';
import { HANDLE_ERROR_LOCALLY } from '../tokens/handle-error-locally.token';

/** URL de prueba usada para disparar peticiones a través del interceptor */
const TEST_URL = '/api/test';

/** Crea un error 403 con el cuerpo de negocio indicado */
function flush403(
  httpMock: HttpTestingController,
  body: { msg?: string | null; status: ErrorResponseEnum; token?: string }
): void {
  const req = httpMock.expectOne(TEST_URL);
  req.flush(body, { status: 403, statusText: 'Forbidden' });
}

describe('httpErrorInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let mainService: MainService;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    mainService = TestBed.inject(MainService);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);

    spyOn(mainService, 'modalError').and.callThrough();
    spyOn(authService, 'clearToken').and.callThrough();
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // ─── UserLogged ────────────────────────────────────────────────────────────

  describe('cuando el status es UserLogged (sin X-Skip-Error-Interceptor)', () => {
    // Requirements: 5.1
    it('debe llamar a clearToken()', (done) => {
      localStorage.setItem('token', 'mi-token');

      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(authService.clearToken).toHaveBeenCalled();
          done();
        },
      });

      flush403(httpMock, { msg: 'Sesión activa en otro dispositivo', status: ErrorResponseEnum.UserLogged });
    });

    // Requirements: 5.2
    it('debe navegar a /auth/login', (done) => {
      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(router.navigateByUrl).toHaveBeenCalledWith('/auth/login');
          done();
        },
      });

      flush403(httpMock, { msg: 'Sesión activa en otro dispositivo', status: ErrorResponseEnum.UserLogged });
    });

    // Requirements: 5.3
    it('debe mostrar modal de tipo WARNING con isLogOut: true y el mensaje de la respuesta', (done) => {
      const msg = 'Sesión activa en otro dispositivo';

      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(mainService.modalError).toHaveBeenCalledWith(
            jasmine.objectContaining({
              alertType: 'WARNING',
              isLogOut: true,
              isOpenModal: true,
              errorMsg: msg,
            })
          );
          done();
        },
      });

      flush403(httpMock, { msg, status: ErrorResponseEnum.UserLogged });
    });

    // Propagación del error (parte de los requisitos generales del interceptor)
    it('debe propagar el error original al llamador', (done) => {
      httpClient.get(TEST_URL).subscribe({
        next: () => fail('Se esperaba un error'),
        error: (err) => {
          expect(err.status).toBe(403);
          done();
        },
      });

      flush403(httpMock, { msg: 'Sesión duplicada', status: ErrorResponseEnum.UserLogged });
    });
  });

  // ─── PermissionDenied ──────────────────────────────────────────────────────

  describe('cuando el status es PermissionDenied (sin X-Skip-Error-Interceptor)', () => {
    // Requirements: 6.1
    it('debe mostrar modal de tipo ERROR con isLogOut: false e isPasswordChange: false', (done) => {
      const msg = 'No tienes permisos para realizar esta acción';

      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(mainService.modalError).toHaveBeenCalledWith(
            jasmine.objectContaining({
              alertType: 'ERROR',
              isLogOut: false,
              isPasswordChange: false,
              isOpenModal: true,
              errorMsg: msg,
            })
          );
          done();
        },
      });

      flush403(httpMock, { msg, status: ErrorResponseEnum.PermissionDenied });
    });

    // Requirements: 6.4
    it('NO debe llamar a navigateByUrl', (done) => {
      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(router.navigateByUrl).not.toHaveBeenCalled();
          done();
        },
      });

      flush403(httpMock, { msg: 'Sin permiso', status: ErrorResponseEnum.PermissionDenied });
    });

    // Requirements: 6.4
    it('NO debe eliminar el token de localStorage', (done) => {
      localStorage.setItem('token', 'token-existente');

      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(authService.clearToken).not.toHaveBeenCalled();
          expect(localStorage.getItem('token')).toBe('token-existente');
          done();
        },
      });

      flush403(httpMock, { msg: 'Sin permiso', status: ErrorResponseEnum.PermissionDenied });
    });

    // Requirements: 6.4
    it('debe propagar el error original al llamador', (done) => {
      httpClient.get(TEST_URL).subscribe({
        next: () => fail('Se esperaba un error'),
        error: (err) => {
          expect(err.status).toBe(403);
          done();
        },
      });

      flush403(httpMock, { msg: 'Sin permiso', status: ErrorResponseEnum.PermissionDenied });
    });
  });

  // ─── PasswordChangeRequired ────────────────────────────────────────────────

  describe('cuando el status es PasswordChangeRequired (sin X-Skip-Error-Interceptor)', () => {
    it('debe almacenar el nuevo token en localStorage con el token de la respuesta', (done) => {
      const nuevoToken = 'token-cambio-pass';
      localStorage.clear();

      httpClient.get(TEST_URL).subscribe({
        error: () => {
          // El setter authService.token actualiza localStorage, lo verificamos así
          expect(localStorage.getItem('token')).toBe(nuevoToken);
          done();
        },
      });

      flush403(httpMock, {
        msg: 'Debes cambiar tu contraseña',
        status: ErrorResponseEnum.PasswordChangeRequired,
        token: nuevoToken,
      });
    });

    it('debe mostrar modal de tipo WARNING con isPasswordChange: true', (done) => {
      const msg = 'Debes cambiar tu contraseña';

      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(mainService.modalError).toHaveBeenCalledWith(
            jasmine.objectContaining({
              alertType: 'WARNING',
              isPasswordChange: true,
              isLogOut: false,
              isOpenModal: true,
              errorMsg: msg,
            })
          );
          done();
        },
      });

      flush403(httpMock, {
        msg,
        status: ErrorResponseEnum.PasswordChangeRequired,
        token: 'token-cambio',
      });
    });

    it('NO debe eliminar el token de localStorage', (done) => {
      localStorage.setItem('token', 'token-sesion');

      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(authService.clearToken).not.toHaveBeenCalled();
          done();
        },
      });

      flush403(httpMock, {
        msg: 'Cambia tu contraseña',
        status: ErrorResponseEnum.PasswordChangeRequired,
        token: 'token-nuevo',
      });
    });

    it('debe propagar el error original al llamador', (done) => {
      httpClient.get(TEST_URL).subscribe({
        next: () => fail('Se esperaba un error'),
        error: (err) => {
          expect(err.status).toBe(403);
          done();
        },
      });

      flush403(httpMock, {
        msg: 'Cambia tu contraseña',
        status: ErrorResponseEnum.PasswordChangeRequired,
        token: 'token-nuevo',
      });
    });
  });

  // ─── X-Skip-Error-Interceptor ──────────────────────────────────────────────

  describe('cuando la petición incluye X-Skip-Error-Interceptor', () => {
    it('NO debe llamar a modalError y debe propagar el error sin tocar sesión ni router', (done) => {
      localStorage.setItem('token', 'token-skip');

      httpClient
        .get(TEST_URL, { headers: { 'X-Skip-Error-Interceptor': 'true' } })
        .subscribe({
          next: () => fail('Se esperaba un error'),
          error: (err) => {
            expect(err.status).toBe(403);
            expect(mainService.modalError).not.toHaveBeenCalled();
            expect(router.navigateByUrl).not.toHaveBeenCalled();
            expect(authService.clearToken).not.toHaveBeenCalled();
            expect(localStorage.getItem('token')).toBe('token-skip');
            done();
          },
        });

      flush403(httpMock, { msg: 'Ignorado', status: ErrorResponseEnum.UserLogged });
    });
  });

  // ─── Property 8: Omisión de X-Skip-Error-Interceptor activa el flujo de negocio ───

  // Feature: auth-services, Property 8: Omisión de X-Skip-Error-Interceptor activa el flujo de negocio
  // Validates: Requirements 7.2, 7.3
  describe('Property 8: omisión vs. presencia de X-Skip-Error-Interceptor', () => {
    it('sin header: debe invocar modalError() para cualquier error HTTP genérico', () => {
      // Usamos un body.status que no coincide con ningún ErrorResponseEnum conocido
      // para aislar la propiedad en el camino genérico del interceptor (sin clearToken ni navegación)
      fc.assert(
        fc.property(
          fc.integer({ min: 400, max: 599 }),
          (httpStatus) => {
            (mainService.modalError as jasmine.Spy).calls.reset();

            let errorReceived = false;
            httpClient.get(TEST_URL).subscribe({
              next: () => { /* no esperado */ },
              error: () => { errorReceived = true; },
            });

            const req = httpMock.expectOne(TEST_URL);
            req.flush(
              { msg: 'error genérico', status: 'unknown_error' },
              { status: httpStatus, statusText: 'Error' }
            );

            expect(mainService.modalError).toHaveBeenCalled();
            expect(errorReceived).toBeTrue();

            httpMock.verify();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('con header X-Skip-Error-Interceptor: NO debe invocar modalError(), router ni tocar sesión para cualquier error HTTP', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 400, max: 599 }),
          fc.string({ minLength: 1 }), // token previo en localStorage
          (httpStatus, prevToken) => {
            localStorage.setItem('token', prevToken);
            (mainService.modalError as jasmine.Spy).calls.reset();
            (router.navigateByUrl as jasmine.Spy).calls.reset();
            (authService.clearToken as jasmine.Spy).calls.reset();

            let errorReceived = false;
            httpClient
              .get(TEST_URL, { headers: { 'X-Skip-Error-Interceptor': 'true' } })
              .subscribe({
                next: () => { /* no esperado */ },
                error: () => { errorReceived = true; },
              });

            const req = httpMock.expectOne(TEST_URL);
            req.flush(
              { msg: 'ignorado', status: 'unknown_error' },
              { status: httpStatus, statusText: 'Error' }
            );

            expect(mainService.modalError).not.toHaveBeenCalled();
            expect(router.navigateByUrl).not.toHaveBeenCalled();
            expect(authService.clearToken).not.toHaveBeenCalled();
            expect(localStorage.getItem('token')).toBe(prevToken);
            expect(errorReceived).toBeTrue();

            httpMock.verify();
            localStorage.clear();
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // ─── Fallback mensaje de error ─────────────────────────────────────────────

  describe('cuando el campo msg está ausente o vacío', () => {
    it('debe usar "Error desconocido" si msg es null', (done) => {
      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(mainService.modalError).toHaveBeenCalledWith(
            jasmine.objectContaining({ errorMsg: 'Error desconocido' })
          );
          done();
        },
      });

      flush403(httpMock, { msg: null as unknown as string, status: ErrorResponseEnum.PermissionDenied });
    });

    it('debe usar "Error desconocido" si msg es undefined', (done) => {
      httpClient.get(TEST_URL).subscribe({
        error: () => {
          expect(mainService.modalError).toHaveBeenCalledWith(
            jasmine.objectContaining({ errorMsg: 'Error desconocido' })
          );
          done();
        },
      });

      const req = httpMock.expectOne(TEST_URL);
      // Enviar sin campo msg
      req.flush({ status: ErrorResponseEnum.PermissionDenied }, { status: 403, statusText: 'Forbidden' });
    });

    // Feature: auth-services, Property 9: Fallback de mensaje de error
    // Validates: Requirements 5.4, 6.3
    it('debe usar "Error desconocido" cuando msg es null, undefined, vacío o solo espacios — para cualquier status de negocio', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant(null),
            fc.constant(undefined),
            fc.constant(''),
            fc.stringMatching(/^\s+$/)
          ),
          fc.constantFrom(
            ErrorResponseEnum.UserLogged,
            ErrorResponseEnum.PermissionDenied,
            ErrorResponseEnum.PasswordChangeRequired
          ),
          (emptyMsg, errorStatus) => {
            (mainService.modalError as jasmine.Spy).calls.reset();
            (authService.clearToken as jasmine.Spy).calls.reset();
            (router.navigateByUrl as jasmine.Spy).calls.reset();

            let errorReceived = false;
            httpClient.get(TEST_URL).subscribe({
              next: () => { /* no esperado */ },
              error: () => { errorReceived = true; },
            });

            const req = httpMock.expectOne(TEST_URL);
            // Construir el body: si emptyMsg es undefined, no incluir el campo msg
            const body: Record<string, unknown> = { status: errorStatus };
            if (emptyMsg !== undefined) {
              body['msg'] = emptyMsg;
            }
            // Para PasswordChangeRequired el interceptor necesita un token
            if (errorStatus === ErrorResponseEnum.PasswordChangeRequired) {
              body['token'] = 'token-test';
            }
            req.flush(body, { status: 403, statusText: 'Forbidden' });

            expect(mainService.modalError).toHaveBeenCalledWith(
              jasmine.objectContaining({ errorMsg: 'Error desconocido' })
            );
            expect(errorReceived).toBeTrue();

            httpMock.verify();
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('mensaje del interceptor según el cuerpo de la respuesta', () => {
    const estadosHttp = fc.constantFrom(400, 401, 403, 500);
    const textoNoVacio = fc.string({ minLength: 1 }).filter((texto) => texto.trim().length > 0);
    const cuerpoSinMsgUtilizable = fc.constantFrom<object | null>(
      {},
      { msg: null },
      { msg: '' },
      { msg: '   ' },
      [],
      [{}],
      [{ msg: null }],
      [{ msg: '  ' }],
      null
    );

    function enviarYResponder(body: object | null, status: number, context?: HttpContext): void {
      httpClient.get(TEST_URL, context ? { context } : undefined).subscribe({ error: () => undefined });
      httpMock.expectOne(TEST_URL).flush(body, { status, statusText: 'Error' });
    }

    function reiniciarEspias(): void {
      (mainService.modalError as jasmine.Spy).calls.reset();
    }

    it('Feature: roles-api-alignment, Property 4: el interceptor muestra el msg recortado', () => {
      fc.assert(
        fc.property(
          estadosHttp,
          textoNoVacio,
          fc.boolean(),
          (status, msg, comoArreglo) => {
            reiniciarEspias();
            const cuerpo = comoArreglo ? [{ msg }] : { msg };

            enviarYResponder(cuerpo, status);

            expect(mainService.modalError).toHaveBeenCalledTimes(1);
            expect(mainService.modalError).toHaveBeenCalledWith(
              jasmine.objectContaining({ errorMsg: msg.trim(), isOpenModal: true })
            );
            httpMock.verify();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('Feature: roles-api-alignment, Property 5: respaldo de módulos cuando falta msg', () => {
      fc.assert(
        fc.property(
          estadosHttp,
          cuerpoSinMsgUtilizable,
          textoNoVacio,
          (status, cuerpo, mensajeRespaldo) => {
            reiniciarEspias();
            const contexto = new HttpContext().set(ERROR_FALLBACK_MESSAGE, mensajeRespaldo);

            enviarYResponder(cuerpo, status, contexto);

            expect(mainService.modalError).toHaveBeenCalledTimes(1);
            expect(mainService.modalError).toHaveBeenCalledWith(
              jasmine.objectContaining({ errorMsg: mensajeRespaldo })
            );
            httpMock.verify();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('Feature: roles-api-alignment, Property 5: sin token de respaldo muestra "Error desconocido"', () => {
      fc.assert(
        fc.property(
          estadosHttp,
          cuerpoSinMsgUtilizable,
          (status, cuerpo) => {
            reiniciarEspias();

            enviarYResponder(cuerpo, status);

            expect(mainService.modalError).toHaveBeenCalledTimes(1);
            expect(mainService.modalError).toHaveBeenCalledWith(
              jasmine.objectContaining({ errorMsg: 'Error desconocido' })
            );
            httpMock.verify();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('403 con espacio final en msg muestra un solo modal con el texto recortado', () => {
      enviarYResponder({ msg: 'No tiene los permisos necesario para este cambio ' }, 403);

      expect(mainService.modalError).toHaveBeenCalledTimes(1);
      expect(mainService.modalError).toHaveBeenCalledWith(
        jasmine.objectContaining({ errorMsg: 'No tiene los permisos necesario para este cambio' })
      );
    });
  });

  describe('token HANDLE_ERROR_LOCALLY', () => {
    const estadosHttp = fc.constantFrom(400, 403, 404, 409, 500);
    const estadosNegocioLocales = fc.constantFrom<string | undefined>(
      ErrorResponseEnum.PermissionDenied,
      ErrorResponseEnum.InvalidToken,
      ErrorResponseEnum.AuthorizationRequired,
      'unknown_error',
      undefined
    );
    const estadosDeSesion = fc.constantFrom(
      ErrorResponseEnum.PasswordChangeRequired,
      ErrorResponseEnum.UserLogged
    );

    function contextoLocal(): HttpContext {
      return new HttpContext().set(HANDLE_ERROR_LOCALLY, true);
    }

    function enviarYResponder(body: object, status: number, context?: HttpContext): HttpErrorResponse[] {
      const errores: HttpErrorResponse[] = [];
      httpClient
        .get(TEST_URL, context ? { context } : undefined)
        .subscribe({ error: (err: HttpErrorResponse) => errores.push(err) });
      httpMock.expectOne(TEST_URL).flush(body, { status, statusText: 'Error' });
      return errores;
    }

    function reiniciarEspias(): void {
      (mainService.modalError as jasmine.Spy).calls.reset();
      (authService.clearToken as jasmine.Spy).calls.reset();
      (router.navigateByUrl as jasmine.Spy).calls.reset();
    }

    it('Feature: catalog-clone-to-branches, Property 13: con el token en true los errores no de sesión se propagan sin abrir el modal', () => {
      fc.assert(
        fc.property(estadosHttp, estadosNegocioLocales, (status, estado) => {
          reiniciarEspias();
          const cuerpo = estado === undefined ? { msg: 'fallo' } : { msg: 'fallo', status: estado };

          const errores = enviarYResponder(cuerpo, status, contextoLocal());

          expect(mainService.modalError).not.toHaveBeenCalled();
          expect(authService.clearToken).not.toHaveBeenCalled();
          expect(router.navigateByUrl).not.toHaveBeenCalled();
          expect(errores.length).toBe(1);
          expect(errores[0].status).toBe(status);
          httpMock.verify();
        }),
        { numRuns: 100 }
      );
    });

    it('Feature: catalog-clone-to-branches, Property 13: con el token en true los errores de sesión conservan el manejo existente', () => {
      fc.assert(
        fc.property(estadosHttp, estadosDeSesion, (status, estado) => {
          reiniciarEspias();
          const cuerpo = { msg: 'sesión', status: estado, token: 'token-nuevo' };

          const errores = enviarYResponder(cuerpo, status, contextoLocal());

          expect(mainService.modalError).toHaveBeenCalledTimes(1);
          expect(mainService.modalError).toHaveBeenCalledWith(
            jasmine.objectContaining({
              isOpenModal: true,
              alertType: 'WARNING',
              isLogOut: estado === ErrorResponseEnum.UserLogged,
              isPasswordChange: estado === ErrorResponseEnum.PasswordChangeRequired,
            })
          );
          expect(errores.length).toBe(1);
          httpMock.verify();
          localStorage.clear();
        }),
        { numRuns: 100 }
      );
    });

    it('Feature: catalog-clone-to-branches, Property 13: sin el token el modal se abre como antes para cualquier error', () => {
      fc.assert(
        fc.property(estadosHttp, estadosNegocioLocales, (status, estado) => {
          reiniciarEspias();
          const cuerpo = estado === undefined ? { msg: 'fallo' } : { msg: 'fallo', status: estado };

          const errores = enviarYResponder(cuerpo, status);

          expect(mainService.modalError).toHaveBeenCalledTimes(1);
          expect(mainService.modalError).toHaveBeenCalledWith(
            jasmine.objectContaining({ errorMsg: 'fallo', isOpenModal: true })
          );
          expect(errores.length).toBe(1);
          httpMock.verify();
        }),
        { numRuns: 100 }
      );
    });
  });
});
