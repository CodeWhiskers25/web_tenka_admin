import { getModifierQuantity } from './get-modifier-quantity.util';

describe('getModifierQuantity', () => {
  it('devuelve la cantidad elegida', () => {
    expect(getModifierQuantity({ 4: 2 }, 4)).toBe(2);
  });

  it('devuelve 0 cuando no hay cantidad', () => {
    expect(getModifierQuantity({}, 4)).toBe(0);
  });
});
