import { computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, Subject, switchMap, tap } from 'rxjs';
import { CompanyService } from '../../admin/services/company-service';
import { CompanyScopedList } from '../interfaces/company-scoped-list.interface';
import { CompanyScopedListOptions } from '../interfaces/company-scoped-list-options.interface';

export function createCompanyScopedList<TParams, TItem>(
  options: CompanyScopedListOptions<TParams, TItem>,
): CompanyScopedList<TParams, TItem> {
  const companyService = inject(CompanyService);

  const items = signal<TItem[]>([]);
  const total = signal(0);
  const error = signal<string | null>(null);
  const isLoading = signal(false);
  const companyId = computed(() => companyService.activeCompany()?.id ?? null);

  const requests$ = new Subject<{ companyId: number; params: TParams }>();
  let lastParams: { value: TParams } | null = null;
  let lastCompanyId: number | null = null;

  const clear = () => {
    items.set([]);
    total.set(0);
  };

  requests$
    .pipe(
      tap(() => {
        isLoading.set(true);
        error.set(null);
      }),
      switchMap(request =>
        options.fetch(request.companyId, request.params).pipe(
          map(page => ({ request, page })),
          catchError(() => of({ request, page: null })),
        ),
      ),
      takeUntilDestroyed(),
    )
    .subscribe(({ request, page }) => {
      if (request.companyId !== companyId()) return;
      isLoading.set(false);
      if (page === null) {
        clear();
        error.set(options.errorMessage);
        return;
      }
      items.set(page.items);
      total.set(page.total);
    });

  effect(() => {
    const current = companyId();
    if (current === lastCompanyId) return;
    lastCompanyId = current;
    clear();
    error.set(null);
    if (current === null || lastParams === null) {
      isLoading.set(false);
      return;
    }
    requests$.next({ companyId: current, params: lastParams.value });
  });

  const reload = (params: TParams) => {
    lastParams = { value: params };
    const current = companyId();
    if (current === null) return;
    lastCompanyId = current;
    requests$.next({ companyId: current, params });
  };

  return { items, total, error, isLoading, companyId, reload };
}
