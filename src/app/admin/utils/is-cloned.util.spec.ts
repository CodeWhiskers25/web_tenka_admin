import * as fc from 'fast-check';
import { isCloned } from './is-cloned.util';
import { normalizeClonedFromId } from './normalize-cloned-from-id.util';

type RawItem = { clonedFromId?: number | null };

const rawItemArb = fc.record(
  { clonedFromId: fc.oneof(fc.integer(), fc.constant(null)) },
  { requiredKeys: [] },
) as fc.Arbitrary<RawItem>;

describe('isCloned', () => {
  it('Feature: catalog-clone-to-branches, Property 4: es verdadero si y solo si clonedFromId no es null ni undefined, de forma independiente por fila', () => {
    fc.assert(
      fc.property(fc.array(rawItemArb), (items) => {
        items.forEach((item) => {
          const expected = item.clonedFromId !== null && item.clonedFromId !== undefined;
          expect(isCloned(item)).toBe(expected);
          expect(isCloned(normalizeClonedFromId(item))).toBe(expected);
        });
      }),
      { numRuns: 100 },
    );
  });
});
