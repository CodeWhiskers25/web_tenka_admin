import * as fc from 'fast-check';
import { getCompanyLabel } from './get-company-label.util';

describe('getCompanyLabel', () => {
  it('Feature: roles-api-alignment, Property 7: Etiqueta de empresa', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.integer({ min: 1, max: 100000 }), fc.constant(null), fc.constant(undefined)),
        fc.oneof(fc.string({ minLength: 1 }), fc.constant(null), fc.constant(undefined)),
        (companyId, companyName) => {
          const permission = { companyId, companyName } as Parameters<typeof getCompanyLabel>[0];
          const hasBoth = companyId != null && companyName != null;
          const expected = hasBoth ? companyName : 'Todas las empresas';
          expect(getCompanyLabel(permission)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});
