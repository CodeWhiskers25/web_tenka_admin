import * as fc from 'fast-check';
import { normalizeClonedFromId } from './normalize-cloned-from-id.util';

type RawItem = { id: number; clonedFromId?: number | null };

const rawItemArb = fc.record(
  {
    id: fc.integer(),
    clonedFromId: fc.oneof(fc.integer(), fc.constant(null)),
  },
  { requiredKeys: ['id'] },
) as fc.Arbitrary<RawItem>;

describe('normalizeClonedFromId', () => {
  it('Feature: catalog-clone-to-branches, Property 4: conserva clonedFromId si existe y usa null si falta, de forma independiente por fila', () => {
    fc.assert(
      fc.property(fc.array(rawItemArb), (items) => {
        const normalized = items.map((item) => normalizeClonedFromId(item));

        expect(normalized.length).toBe(items.length);
        normalized.forEach((result, index) => {
          const original = items[index];
          expect(result.id).toBe(original.id);
          expect(result.clonedFromId).toBe(original.clonedFromId ?? null);
          expect(result).toEqual(normalizeClonedFromId(original));
        });
      }),
      { numRuns: 100 },
    );
  });
});
