import { MenuItemModifier } from '../../admin/interfaces/menu-item-modifier.interface';
import { calculateFinalPrice } from './calculate-final-price.util';

describe('calculateFinalPrice', () => {
  const build = (overrides: Partial<MenuItemModifier>): MenuItemModifier => ({
    id: 4,
    productId: 301,
    productName: 'Queso extra',
    price: 2500,
    minSelection: 0,
    maxSelection: 3,
    isRequired: false,
    isActive: true,
    ...overrides,
  });

  it('suma el precio del ítem y los modificadores por cantidad', () => {
    const modifiers = [build({}), build({ id: 5, price: 0 })];
    expect(calculateFinalPrice(18000, modifiers, { 4: 2, 5: 1 })).toBe(23000);
  });

  it('devuelve el precio del ítem sin selección', () => {
    expect(calculateFinalPrice(18000, [build({})], {})).toBe(18000);
  });

  it('excluye modificadores inactivos', () => {
    expect(calculateFinalPrice(18000, [build({ isActive: false })], { 4: 2 })).toBe(18000);
  });

  it('redondea a 2 decimales', () => {
    expect(calculateFinalPrice(0.1, [build({ price: 0.2 })], { 4: 1 })).toBe(0.3);
  });
});
