import * as fc from 'fast-check';
import { extractCollection } from './extract-collection.util';

describe('Feature: catalog-clone-to-branches, Property 17: Extracción tolerante de colecciones', () => {
  const keyArb = fc.string({ minLength: 1 }).filter((key) => key !== '__proto__');
  const nonArrayArb = fc.oneof(
    fc.constant(null),
    fc.constant(undefined),
    fc.string(),
    fc.integer(),
    fc.boolean(),
    fc.dictionary(fc.string(), fc.anything())
  );
  const nonObjectRespArb = fc.oneof(
    fc.constant(null),
    fc.constant(undefined),
    fc.string(),
    fc.integer(),
    fc.boolean()
  );

  it('devuelve el arreglo en resp[key] cuando es un arreglo', () => {
    fc.assert(
      fc.property(keyArb, fc.array(fc.anything()), (key, items) => {
        expect(extractCollection({ [key]: items }, key)).toEqual(items);
      }),
      { numRuns: 100 }
    );
  });

  it('devuelve [] cuando la clave no existe', () => {
    fc.assert(
      fc.property(keyArb, fc.dictionary(fc.string(), fc.anything()), (key, resp) => {
        const { [key]: _omitted, ...rest } = resp;
        expect(extractCollection(rest, key)).toEqual([]);
      }),
      { numRuns: 100 }
    );
  });

  it('devuelve [] cuando el valor no es un arreglo', () => {
    fc.assert(
      fc.property(keyArb, nonArrayArb, (key, value) => {
        expect(extractCollection({ [key]: value }, key)).toEqual([]);
      }),
      { numRuns: 100 }
    );
  });

  it('devuelve [] sin lanzar cuando resp es null, undefined o no es objeto', () => {
    fc.assert(
      fc.property(keyArb, nonObjectRespArb, (key, resp) => {
        expect(() => extractCollection(resp, key)).not.toThrow();
        expect(extractCollection(resp, key)).toEqual([]);
      }),
      { numRuns: 100 }
    );
  });
});
