import * as fc from 'fast-check';
import { buildSelectionBody } from './build-selection-body.util';

describe('Feature: product-modifiers, Property 7: El cuerpo de la selección contiene exactamente los ids elegidos', () => {
  it('optionIds es igual a los ids de entrada en el mismo orden', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 1_000_000 })), (ids) => {
        expect(buildSelectionBody(ids).optionIds).toEqual(ids);
      }),
      { numRuns: 100 },
    );
  });

  it('devuelve optionIds vacío para una selección vacía', () => {
    expect(buildSelectionBody([])).toEqual({ optionIds: [] });
  });
});
