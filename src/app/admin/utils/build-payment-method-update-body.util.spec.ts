import * as fc from 'fast-check';
import { UpdatePaymentMethodBody } from '../interfaces/update-payment-method-body.interface';
import { buildPaymentMethodUpdateBody } from './build-payment-method-update-body.util';

const originalArb = fc.record({
  name: fc.string({ minLength: 1, maxLength: 20 }),
  isActive: fc.boolean(),
});

const currentArb = fc.record(
  {
    name: fc.string({ minLength: 1, maxLength: 20 }),
    isActive: fc.boolean(),
  },
  { requiredKeys: [] },
);

describe('buildPaymentMethodUpdateBody', () => {
  it('Feature: payment-methods, Property 5: El cuerpo de edición contiene solo los campos modificados', () => {
    fc.assert(
      fc.property(originalArb, currentArb, (original, current: UpdatePaymentMethodBody) => {
        const body = buildPaymentMethodUpdateBody(original, current);

        const nameChanged = current.name !== undefined && current.name !== original.name;
        const activeChanged = current.isActive !== undefined && current.isActive !== original.isActive;

        expect('name' in body).toBe(nameChanged);
        expect('isActive' in body).toBe(activeChanged);
        if (nameChanged) {
          expect(body.name).toBe(current.name);
        }
        if (activeChanged) {
          expect(body.isActive).toBe(current.isActive);
        }
        expect(Object.keys(body).length === 0).toBe(!nameChanged && !activeChanged);
      }),
      { numRuns: 100 },
    );
  });

  it('Feature: payment-methods, Property 5: Sin diferencias el cuerpo está vacío', () => {
    fc.assert(
      fc.property(originalArb, (original) => {
        expect(buildPaymentMethodUpdateBody(original, { ...original })).toEqual({});
      }),
      { numRuns: 100 },
    );
  });
});
