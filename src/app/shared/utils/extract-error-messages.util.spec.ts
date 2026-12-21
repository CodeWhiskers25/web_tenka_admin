import * as fc from 'fast-check';
import { extractErrorMessages } from './extract-error-messages.util';

describe('Feature: product-modifiers, Property 9: Extracción de mensajes de error', () => {
  it('devuelve todos los msg de un arreglo en el mismo orden', () => {
    fc.assert(
      fc.property(fc.array(fc.record({ msg: fc.string() })), (entries) => {
        expect(extractErrorMessages(entries)).toEqual(entries.map((entry) => entry.msg));
      }),
      { numRuns: 100 },
    );
  });

  it('devuelve una lista con el único mensaje de un objeto {msg}', () => {
    fc.assert(
      fc.property(fc.string(), (msg) => {
        expect(extractErrorMessages({ msg })).toEqual([msg]);
      }),
      { numRuns: 100 },
    );
  });
});
