import { MenuItemModifierGroup } from '../../admin/interfaces/menu-item-modifier-group.interface';
import { normalizeModifierGroups } from './normalize-modifier-groups.util';

describe('normalizeModifierGroups', () => {
  it('devuelve un arreglo vacío cuando no hay grupos', () => {
    expect(normalizeModifierGroups({} as { modifierGroups?: MenuItemModifierGroup[] }).modifierGroups).toEqual([]);
  });

  it('completa options vacío en grupos sin opciones', () => {
    const group = { id: 1, name: 'Verduras' } as MenuItemModifierGroup;
    expect(normalizeModifierGroups({ modifierGroups: [group] }).modifierGroups[0].options).toEqual([]);
  });

  it('conserva los demás campos y es idempotente', () => {
    const group = { id: 1, name: 'Verduras', options: [{ id: 2 }] } as MenuItemModifierGroup;
    const once = normalizeModifierGroups({ id: 9, modifierGroups: [group] });
    expect(once.id).toBe(9);
    expect(normalizeModifierGroups(once)).toEqual(once);
  });
});
