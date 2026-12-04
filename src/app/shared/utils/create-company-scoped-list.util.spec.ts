import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as fc from 'fast-check';
import { Subject } from 'rxjs';
import { CompanyService } from '../../admin/services/company-service';
import { Company } from '../../admin/interfaces/company.interface';
import { ListPage } from '../interfaces/list-page.interface';
import { createCompanyScopedList } from './create-company-scoped-list.util';

interface RecordedFetch {
  companyId: number;
  params: string;
  response$: Subject<ListPage<number>>;
}

const MENSAJE_ERROR = 'No se pudo cargar la lista.';

const empresaConId = (id: number): Company => ({ id } as Company);

const pageArbitrary = fc.record({
  items: fc.array(fc.integer(), { maxLength: 5 }),
  total: fc.nat({ max: 100 }),
});

const scenarioArbitrary = fc.record({
  companyIds: fc.uniqueArray(fc.integer({ min: 1, max: 1000 }), { minLength: 2, maxLength: 6 }),
  paramsPerCompany: fc.array(fc.string(), { minLength: 6, maxLength: 6 }),
  stalePage: pageArbitrary,
  finalPage: pageArbitrary,
  finalFails: fc.boolean(),
});

describe('createCompanyScopedList', () => {
  it('Feature: catalog-clone-to-branches, Property 8: La última empresa activa gana', () => {
    fc.assert(
      fc.property(scenarioArbitrary, ({ companyIds, paramsPerCompany, stalePage, finalPage, finalFails }) => {
        const activeCompany = signal<Company | null>(empresaConId(companyIds[0]));
        const fetches: RecordedFetch[] = [];

        TestBed.configureTestingModule({
          providers: [{ provide: CompanyService, useValue: { activeCompany } }],
        });

        const list = TestBed.runInInjectionContext(() =>
          createCompanyScopedList<string, number>({
            errorMessage: MENSAJE_ERROR,
            fetch: (companyId, params) => {
              const response$ = new Subject<ListPage<number>>();
              fetches.push({ companyId, params, response$ });
              return response$;
            },
          }),
        );

        TestBed.tick();

        companyIds.forEach((companyId, index) => {
          if (index > 0) {
            activeCompany.set(empresaConId(companyId));
            TestBed.tick();

            const lastFetch = fetches[fetches.length - 1];
            expect(list.items()).toEqual([]);
            expect(list.total()).toBe(0);
            expect(lastFetch.companyId).toBe(companyId);
            expect(lastFetch.params).toBe(paramsPerCompany[index - 1]);
          }
          list.reload(paramsPerCompany[index]);
        });

        const lastCompanyId = companyIds[companyIds.length - 1];
        const lastParams = paramsPerCompany[companyIds.length - 1];
        const lastFetch = fetches[fetches.length - 1];
        expect(lastFetch.companyId).toBe(lastCompanyId);
        expect(lastFetch.params).toBe(lastParams);

        fetches
          .filter(fetch => fetch !== lastFetch)
          .forEach(fetch => fetch.response$.next(stalePage));
        expect(list.items()).toEqual([]);
        expect(list.total()).toBe(0);

        if (finalFails) {
          lastFetch.response$.error(new Error('fallo'));
          expect(list.items()).toEqual([]);
          expect(list.total()).toBe(0);
          expect(list.error()).toBe(MENSAJE_ERROR);
        } else {
          lastFetch.response$.next(finalPage);
          expect(list.items()).toEqual(finalPage.items);
          expect(list.total()).toBe(finalPage.total);
          expect(list.error()).toBeNull();
        }
        expect(list.isLoading()).toBeFalse();

        TestBed.resetTestingModule();
      }),
      { numRuns: 100 },
    );
  });
});
