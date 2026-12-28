import * as fc from 'fast-check';

import { PAYMENT_METHOD_NAME_MAX_LENGTH } from '../constants/payment-method-name-max-length.constant';
import { PaymentMethodFilters } from '../interfaces/payment-method-filters.interface';
import { buildPaymentMethodParams } from './build-payment-method-params.util';

describe('buildPaymentMethodParams', () => {
  const numRuns = 100;

  const optional = <T>(arb: fc.Arbitrary<T>) => fc.option(arb, { nil: undefined });

  const filtersArb: fc.Arbitrary<PaymentMethodFilters> = fc
    .record({
      search: optional(fc.string({ maxLength: 150 })),
      isActive: optional(fc.boolean()),
      scope: optional(fc.constantFrom<'global' | 'own'>('global', 'own')),
    })
    .map((filters) => filters as PaymentMethodFilters);

  const pagingArb = fc.record({
    page: fc.integer({ min: 1, max: 1000 }),
    limit: fc.integer({ min: 1, max: 100 }),
  });

  const expectedSearch = (search?: string) =>
    (search ?? '').trim().slice(0, PAYMENT_METHOD_NAME_MAX_LENGTH).trim();

  const expectedKeys = (filters: PaymentMethodFilters, withPaging: boolean) => {
    const keys: string[] = [];
    if (withPaging) keys.push('page', 'limit');
    if (expectedSearch(filters.search)) keys.push('search');
    if (filters.isActive !== undefined) keys.push('isActive');
    if (filters.scope !== undefined) keys.push('scope');
    return keys.sort();
  };

  it('Feature: payment-methods, Property 2: los parámetros del listado reflejan exactamente los filtros definidos', () => {
    fc.assert(
      fc.property(filtersArb, fc.option(pagingArb, { nil: undefined }), (filters, paging) => {
        const params = buildPaymentMethodParams(filters, paging);
        const search = expectedSearch(filters.search);
        const searchValue = params.get('search');
        const searchMatches = search
          ? searchValue !== null && searchValue.length <= PAYMENT_METHOD_NAME_MAX_LENGTH && searchValue === searchValue.trim()
          : searchValue === null;
        const isActiveMatches =
          filters.isActive === undefined || params.get('isActive') === String(filters.isActive);
        const scopeMatches = filters.scope === undefined || params.get('scope') === filters.scope;
        return (
          [...params.keys()].sort().join(',') === expectedKeys(filters, !!paging).join(',') &&
          searchMatches &&
          isActiveMatches &&
          scopeMatches
        );
      }),
      { numRuns },
    );
  });

  it('Feature: payment-methods, Property 2: sin filtros ni paginación no genera ninguna clave', () => {
    expect(buildPaymentMethodParams().keys().length).toBe(0);
    expect(buildPaymentMethodParams({}).keys().length).toBe(0);
  });

  it('Feature: payment-methods, Property 3: el listado sin paginar nunca envía page ni limit', () => {
    fc.assert(
      fc.property(filtersArb, (filters) => {
        const params = buildPaymentMethodParams(filters);
        return !params.has('page') && !params.has('limit');
      }),
      { numRuns },
    );
  });

  it('Feature: payment-methods, Property 3: el selector de activos conserva isActive=true sin page ni limit', () => {
    fc.assert(
      fc.property(filtersArb, (filters) => {
        const params = buildPaymentMethodParams({ ...filters, isActive: true });
        return params.get('isActive') === 'true' && !params.has('page') && !params.has('limit');
      }),
      { numRuns },
    );
  });
});
