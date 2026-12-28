import { HttpErrorResponse } from '@angular/common/http';
import * as fc from 'fast-check';
import { getErrorMessage } from './http-error.utils';

const msgArbitrary = fc
  .string({ minLength: 1 })
  .map(value => value.trim())
  .filter(value => value.length > 0);

const otherItemArbitrary = fc.record({ msg: fc.string() });

const arrayBodyArbitrary = fc
  .tuple(msgArbitrary, fc.array(otherItemArbitrary, { maxLength: 4 }))
  .map(([first, rest]) => ({ body: [{ msg: first }, ...rest], expected: first }));

const objectBodyArbitrary = msgArbitrary.map(msg => ({ body: { msg }, expected: msg }));

const bodyWithMsgArbitrary = fc.oneof(arrayBodyArbitrary, objectBodyArbitrary);

const bodyWithoutMsgArbitrary = fc.oneof(
  fc.constant(null),
  fc.constant([]),
  fc.constant({}),
  fc.record({ other: fc.string() }),
  fc.array(fc.record({ other: fc.string() }), { minLength: 1, maxLength: 3 }),
);

describe('Mensaje de error de métodos de pago', () => {
  it('Feature: payment-methods, Property 9: el mensaje de error mostrado es el primer msg recibido', () => {
    fc.assert(
      fc.property(bodyWithMsgArbitrary, fc.string(), ({ body, expected }, fallback) => {
        const err = new HttpErrorResponse({ status: 400, error: body });
        expect(getErrorMessage(err, fallback)).toBe(expected);
      }),
      { numRuns: 100 },
    );
  });

  it('Feature: payment-methods, Property 9: sin msg se muestra el mensaje de respaldo', () => {
    fc.assert(
      fc.property(bodyWithoutMsgArbitrary, fc.string(), (body, fallback) => {
        const err = new HttpErrorResponse({ status: 400, error: body });
        expect(getErrorMessage(err, fallback)).toBe(fallback);
      }),
      { numRuns: 100 },
    );
  });
});
