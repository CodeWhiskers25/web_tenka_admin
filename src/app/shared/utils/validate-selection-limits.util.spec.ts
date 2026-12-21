import * as fc from 'fast-check';
import { validateSelectionLimits } from './validate-selection-limits.util';

const NUM_RUNS = 100;

const limitValueArb = fc.oneof(
  fc.integer({ min: -5, max: 20 }),
  fc.double({ min: -5, max: 20, noNaN: true }),
  fc.constantFrom<unknown>(null, undefined, '3', NaN, Infinity, true),
);

const isValid = (min: unknown, max: unknown, activeOptionCount: number): boolean =>
  Number.isInteger(min) &&
  Number.isInteger(max) &&
  (min as number) >= 0 &&
  (max as number) >= 1 &&
  (max as number) >= (min as number) &&
  (min as number) <= activeOptionCount;

describe('Feature: product-modifiers, Property 3: Validación de límites de selección', () => {
  it('devuelve null si y solo si los límites cumplen todas las reglas', () => {
    fc.assert(
      fc.property(
        limitValueArb,
        limitValueArb,
        fc.integer({ min: 0, max: 20 }),
        (min, max, activeOptionCount) =>
          (validateSelectionLimits(min, max, activeOptionCount) === null) ===
          isValid(min, max, activeOptionCount),
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('devuelve null para enteros que cumplen todas las reglas', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 20 }),
        fc.integer({ min: 0, max: 20 }),
        (min, extra) =>
          validateSelectionLimits(min, Math.max(1, min) + extra, min + extra) === null,
      ),
      { numRuns: NUM_RUNS },
    );
  });
});
