import * as fc from 'fast-check';
import { formatPrice } from './format-price.util';

const TWO_DECIMALS_PATTERN = /^\d+\.\d{2}$/;
const MAX_HALF_CENT_DIFFERENCE = 0.005;

describe('Feature: product-modifiers, Property 6: Formato de precio con dos decimales', () => {
  it('produce exactamente dos decimales y difiere del valor en menos de 0.005', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1e12, noNaN: true, noDefaultInfinity: true }), (value) => {
        const result = formatPrice(value);
        return (
          TWO_DECIMALS_PATTERN.test(result) &&
          Math.abs(Number(result) - value) < MAX_HALF_CENT_DIFFERENCE
        );
      }),
      { numRuns: 100 },
    );
  });
});
