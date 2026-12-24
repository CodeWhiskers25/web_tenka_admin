import { buildSandwichItem } from '../testing/build-sandwich-item';
import { calculateFinalPrice } from './calculate-final-price.util';
describe('calculateFinalPrice', () => {
  it('devuelve el precio del ítem sin opciones elegidas', () => {
    expect(calculateFinalPrice(buildSandwichItem(), [])).toBe(20000);
  });
  it('suma el precio de cada opción elegida (ejemplo del Sandwich)', () => {
    expect(calculateFinalPrice(buildSandwichItem(), [1, 2, 7, 8, 10])).toBe(30000);
  });
  it('ignora opciones inactivas y de grupos inactivos', () => {
    const item = buildSandwichItem();
    item.modifierGroups[2].options[0].isActive = false;
    item.modifierGroups[1].isActive = false;
    expect(calculateFinalPrice(item, [7, 8, 10])).toBe(25000);
  });
  it('no suma dos veces una opción repetida', () => {
    expect(calculateFinalPrice(buildSandwichItem(), [8, 8])).toBe(25000);
  });
});
