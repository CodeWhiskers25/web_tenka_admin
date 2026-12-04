import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import * as fc from 'fast-check';
import { ApplicationService } from './application-service';
import { ActiveApplication } from '../interfaces/active-application.interface';
import { environment } from '../../../environments/environment';

describe('ApplicationService', () => {
  let service: ApplicationService;
  let httpMock: HttpTestingController;
  const url = `${environment.baseUrl}/application`;

  const activeApplicationArb: fc.Arbitrary<ActiveApplication> = fc.record({
    id: fc.integer({ min: 1, max: 100000 }),
    name: fc.string(),
    description: fc.string(),
    isActive: fc.boolean(),
    isDelete: fc.boolean(),
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApplicationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('Feature: roles-api-alignment, Property 1: emite las aplicaciones activas sin alteración', () => {
    fc.assert(
      fc.property(fc.array(activeApplicationArb), (apps) => {
        let emitted: ActiveApplication[] | undefined;
        service.getActiveApplications().subscribe((value) => (emitted = value));
        const req = httpMock.expectOne(`${url}/all`);
        expect(req.request.method).toBe('GET');
        expect(req.request.params.keys().length).toBe(0);
        req.flush(JSON.parse(JSON.stringify(apps)));
        expect(emitted).toEqual(apps);
        expect(emitted!.length).toBe(apps.length);
      }),
      { numRuns: 100 },
    );
  });

  it('getActiveApplications() usa environment.baseUrl y no envía headers manuales', () => {
    service.getActiveApplications().subscribe();
    const req = httpMock.expectOne(`${environment.baseUrl}/application/all`);
    expect(req.request.url.startsWith(environment.baseUrl)).toBeTrue();
    expect(req.request.headers.keys().length).toBe(0);
    req.flush([]);
  });

  it('getActiveApplications() propaga el error 500 sin emitir valores', () => {
    const next = jasmine.createSpy('next');
    let status: number | undefined;
    service.getActiveApplications().subscribe({
      next,
      error: (err) => (status = err.status),
    });
    httpMock
      .expectOne(`${url}/all`)
      .flush({ message: 'error' }, { status: 500, statusText: 'Internal Server Error' });
    expect(next).not.toHaveBeenCalled();
    expect(status).toBe(500);
  });

  it('getApplications() hace GET /application con page y limit', () => {
    service.getApplications(2, 25).subscribe();
    const req = httpMock.expectOne((r) => r.url === url);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('25');
    req.flush({ total: 0, page: 2, limit: 25, totalPages: 0, hasNextPage: false, items: [] });
  });

  it('getApplication() hace GET /application/:id', () => {
    service.getApplication(7).subscribe();
    const req = httpMock.expectOne(`${url}/7`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 7, name: 'App', description: '', token: 't', isActive: true, isDelete: false });
  });
});
