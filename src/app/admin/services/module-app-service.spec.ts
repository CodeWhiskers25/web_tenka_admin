import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import * as fc from 'fast-check';
import { ModuleAppService } from './module-app-service';
import { environment } from '../../../environments/environment';
import { ERROR_FALLBACK_MESSAGE } from '../../shared/tokens/error-fallback-message.token';

describe('ModuleAppService', () => {
  let service: ModuleAppService;
  let httpMock: HttpTestingController;
  const url = `${environment.baseUrl}/module-app`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ModuleAppService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('Feature: roles-api-alignment, Property 2: Parámetros de consulta de módulos', () => {
    fc.assert(
      fc.property(fc.option(fc.integer({ min: 1, max: 100000 }), { nil: undefined }), (applicationId) => {
        service.getModules(applicationId).subscribe();
        const req = httpMock.expectOne((r) => r.url === url);
        const keys = req.request.params.keys();
        expect(req.request.method).toBe('GET');
        expect(req.request.params.has('page')).toBeFalse();
        expect(req.request.params.has('limit')).toBeFalse();
        if (applicationId === undefined) {
          expect(keys.length).toBe(0);
        } else {
          expect(keys).toEqual(['applicationId']);
          expect(req.request.params.get('applicationId')).toBe(String(applicationId));
        }
        req.flush([]);
      }),
      { numRuns: 100 },
    );
  });

  it('getModules() consulta /module-app bajo environment.baseUrl y emite el arreglo plano', () => {
    let emitted: unknown;
    service.getModules().subscribe((value) => (emitted = value));
    const req = httpMock.expectOne(url);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1 }]);
    expect(emitted).toEqual([{ id: 1 }]);
  });

  it('getModules() sin applicationId no envía parámetros', () => {
    service.getModules().subscribe();
    const req = httpMock.expectOne(url);
    expect(req.request.params.keys().length).toBe(0);
    req.flush([]);
  });

  it('getModules() con applicationId lo envía y no envía page ni limit', () => {
    service.getModules(7).subscribe();
    const req = httpMock.expectOne((r) => r.url === url);
    expect(req.request.params.get('applicationId')).toBe('7');
    expect(req.request.params.has('page')).toBeFalse();
    expect(req.request.params.has('limit')).toBeFalse();
    req.flush([]);
  });

  it('getModules() envía el mensaje de respaldo en el contexto', () => {
    service.getModules().subscribe();
    const req = httpMock.expectOne(url);
    expect(req.request.context.get(ERROR_FALLBACK_MESSAGE)).toBe('No se pudieron cargar los módulos');
    req.flush([]);
  });

  it('getModule() envía GET a /module-app/:id', () => {
    service.getModule(5).subscribe();
    const req = httpMock.expectOne(`${url}/5`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });
});
