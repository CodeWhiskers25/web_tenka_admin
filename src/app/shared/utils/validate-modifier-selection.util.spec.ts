import { MenuItemModifier } from '../../admin/interfaces/menu-item-modifier.interface';
import { validateModifierSelection } from './validate-modifier-selection.util';

describe('validateModifierSelection', () => {
  const build = (overrides: Partial<MenuItemModifier> = {}): MenuItemModifier => ({
    id: 5,
    productId: 303,
    productName: 'Término',
    price: 0,
    minSelection: 1,
    maxSelection: 2,
    isRequired: true,
    isActive: true,
    ...overrides,
  });

  it('marca error si es requerido y la cantidad está por debajo del mínimo', () => {
    expect(validateModifierSelection([build()], { 5: 0 })[5]).toBeDefined();
  });

  it('acepta la cantidad igual al mínimo', () => {
    expect(validateModifierSelection([build()], { 5: 1 })).toEqual({});
  });

  it('marca error si supera el máximo', () => {
    expect(validateModifierSelection([build()], { 5: 3 })[5]).toContain('máximo 2');
  });

  it('ignora modificadores inactivos', () => {
    expect(validateModifierSelection([build({ isActive: false })], { 5: 9 })).toEqual({});
  });

  it('con selección vacía marca solo los requeridos', () => {
    const optional = build({ id: 6, isRequired: false, minSelection: 0 });
    expect(Object.keys(validateModifierSelection([build(), optional], {}))).toEqual(['5']);
  });
});
