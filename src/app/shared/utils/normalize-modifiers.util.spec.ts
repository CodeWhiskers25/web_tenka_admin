import * as fc from 'fast-check';
import { MenuItemModifier } from '../../admin/interfaces/menu-item-modifier.interface';
import { normalizeModifiers } from './normalize-modifiers.util';

const NUM_RUNS = 100;

const modifierArb = fc.record({
  id: fc.integer({ min: 1, max: 1_000_000 }),
  name: fc.string({ minLength: 1, maxLength: 20 }),
}) as unknown as fc.Arbitrary<MenuItemModifier>;

const itemArb = fc.record(
  {
    id: fc.integer({ min: 1, max: 1_000_000 }),
    name: fc.string({ maxLength: 30 }),
    price: fc.double({ min: 0, max: 10_000, noNaN: true }),
    active: fc.boolean(),
    modifiers: fc.array(modifierArb, { maxLength: 5 }),
  },
  { requiredKeys: ['id', 'name'] },
);

describe('Feature: product-modifiers, Property 5: Normalización de modificadores', () => {
  it('devuelve siempre un arreglo en modifiers', () => {
    fc.assert(
      fc.property(itemArb, (item) => Array.isArray(normalizeModifiers(item).modifiers)),
      { numRuns: NUM_RUNS },
    );
  });

  it('conserva los demás campos', () => {
    fc.assert(
      fc.property(itemArb, (item) => {
        const { modifiers: _ignored, ...expected } = item;
        const { modifiers: _normalized, ...actual } = normalizeModifiers(item);
        expect(actual).toEqual(expected);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('conserva el arreglo original cuando existe', () => {
    fc.assert(
      fc.property(itemArb, (item) => {
        const result = normalizeModifiers(item);
        if (item.modifiers) {
          expect(result.modifiers).toEqual(item.modifiers);
        } else {
          expect(result.modifiers).toEqual([]);
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('es idempotente', () => {
    fc.assert(
      fc.property(itemArb, (item) => {
        const once = normalizeModifiers(item);
        expect(normalizeModifiers(once)).toEqual(once);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
