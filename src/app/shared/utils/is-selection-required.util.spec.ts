import * as fc from 'fast-check';
import { isSelectionRequired } from './is-selection-required.util';

describe('Feature: product-modifiers, Property 4: Un grupo es obligatorio si y solo si minSelection > 0', () => {
  it('devuelve true exactamente cuando minSelection es mayor que cero', () => {
    fc.assert(
      fc.property(fc.integer({ min: -1000, max: 1000 }), (minSelection) => {
        expect(isSelectionRequired(minSelection)).toBe(minSelection > 0);
      }),
      { numRuns: 100 }
    );
  });

  it('cero no es obligatorio y uno sí lo es', () => {
    expect(isSelectionRequired(0)).toBeFalse();
    expect(isSelectionRequired(1)).toBeTrue();
  });
});
