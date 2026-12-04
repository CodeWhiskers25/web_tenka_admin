import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  HttpContext,
  HttpEvent,
  HttpHandlerFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Observable, of } from 'rxjs';
import * as fc from 'fast-check';

import { companyContextInterceptor } from './company-context-interceptor';
import { CompanyService } from '../../admin/services/company-service';
import { Company } from '../../admin/interfaces/company.interface';
import { COMPANY_CONTEXT } from '../tokens/company-context.token';
import { NO_ACTIVE_COMPANY_MESSAGE } from '../constants/no-active-company-message.constant';

const METHODS_WITH_BODY = ['POST', 'PUT', 'PATCH'] as const;
const METHODS_WITHOUT_BODY = ['GET', 'DELETE', 'HEAD', 'OPTIONS'] as const;

describe('companyContextInterceptor', () => {
  const activeCompany = signal<Company | null>(null);

  const run = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> =>
    TestBed.runInInjectionContext(() => companyContextInterceptor(req, next));

  const buildRequest = (
    method: string,
    url: string,
    body: unknown,
    useContext: boolean,
  ): HttpRequest<unknown> => {
    const context = new HttpContext().set(COMPANY_CONTEXT, useContext);
    if ((METHODS_WITH_BODY as readonly string[]).includes(method)) {
      return new HttpRequest<unknown>(method as 'POST', url, body, { context });
    }
    return new HttpRequest<unknown>(method as 'GET', url, { context });
  };

  beforeEach(() => {
    activeCompany.set(null);
    TestBed.configureTestingModule({
      providers: [{ provide: CompanyService, useValue: { activeCompany } }],
    });
  });

  it('Feature: roles-module-refinements, Property 1: El interceptor aplica la empresa activa', () => {
    const requestArb = fc.record({
      method: fc.constantFrom(...METHODS_WITH_BODY, ...METHODS_WITHOUT_BODY),
      path: fc.stringMatching(/^[a-z0-9]{1,12}(\/[a-z0-9]{1,12}){0,3}$/),
      body: fc.jsonValue(),
    });

    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1_000_000 }), requestArb, (companyId, data) => {
        activeCompany.set({ id: companyId } as Company);
        const url = `https://api.test/${data.path}`;
        const sent: HttpRequest<unknown>[] = [];
        const next: HttpHandlerFn = (r) => {
          sent.push(r);
          return of(new HttpResponse({ status: 200 }));
        };

        const original = buildRequest(data.method, url, data.body, true);
        run(original, next).subscribe();

        expect(sent.length).toBe(1);
        expect(sent[0].params.get('companyId')).toBe(String(companyId));
        expect(sent[0].method).toBe(original.method);
        expect(sent[0].url).toBe(original.url);
        expect(sent[0].body).toEqual(original.body);

        sent.length = 0;
        const untouched = buildRequest(data.method, url, data.body, false);
        run(untouched, next).subscribe();

        expect(sent.length).toBe(1);
        expect(sent[0]).toBe(untouched);
        expect(sent[0].params.has('companyId')).toBeFalse();
      }),
      { numRuns: 100 },
    );
  });

  it('no envía la petición cuando no hay empresa activa', () => {
    const next = jasmine.createSpy('next').and.returnValue(of(new HttpResponse({ status: 200 })));
    let error: Error | undefined;

    run(buildRequest('GET', 'https://api.test/role', null, true), next).subscribe({
      error: (e) => (error = e),
    });

    expect(next).not.toHaveBeenCalled();
    expect(error?.message).toBe(NO_ACTIVE_COMPANY_MESSAGE);
  });
});
