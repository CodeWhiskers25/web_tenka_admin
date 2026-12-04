import * as fc from 'fast-check';
import { Observable, of } from 'rxjs';

import { NO_ACTIVE_COMPANY_MESSAGE } from '../constants/no-active-company-message.constant';
import { withCompanyId } from './with-company-id.util';

describe('Feature: catalog-clone-to-branches, Property 2: Guarda de `companyId`', () => {
  const invalidIdArb = fc.oneof(
    fc.constant(null),
    fc.constant(undefined),
    fc.constant(''),
    fc.stringMatching(/^\s+$/),
    fc.constantFrom('abc', 'NaN', 'Infinity', '12abc'),
    fc.string({ minLength: 1 }).filter((value) => value.trim() !== '' && !Number.isFinite(Number(value)))
  );

  const validIdArb = fc.oneof(
    fc.integer({ min: 0, max: 1_000_000 }),
    fc.integer({ min: 0, max: 1_000_000 }).map(String)
  );

  function createRequestSpy() {
    return jasmine
      .createSpy<(id: number) => Observable<number>>('request')
      .and.callFake((id: number) => of(id));
  }

  it('emite error con el mensaje de empresa no activa y no invoca la petición para ids inválidos', () => {
    fc.assert(
      fc.property(invalidIdArb, (companyId) => {
        const request = createRequestSpy();
        let error: Error | undefined;
        let emitted = false;

        withCompanyId(companyId, request).subscribe({
          next: () => (emitted = true),
          error: (err) => (error = err),
        });

        expect(emitted).toBeFalse();
        expect(error?.message).toBe(NO_ACTIVE_COMPANY_MESSAGE);
        expect(request).not.toHaveBeenCalled();
      }),
      { numRuns: 100 }
    );
  });

  it('invoca la petición una vez con el id numérico y emite su valor para ids válidos', () => {
    fc.assert(
      fc.property(validIdArb, (companyId) => {
        const request = createRequestSpy();
        const values: number[] = [];

        withCompanyId(companyId, request).subscribe((value) => values.push(value));

        expect(request).toHaveBeenCalledTimes(1);
        expect(request).toHaveBeenCalledWith(Number(companyId));
        expect(values).toEqual([Number(companyId)]);
      }),
      { numRuns: 100 }
    );
  });
});
