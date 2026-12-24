import { MenuItemModifierGroup } from '../../admin/interfaces/menu-item-modifier-group.interface';

export function normalizeModifierGroups<T extends { modifierGroups?: MenuItemModifierGroup[] }>(
  item: T,
): T & { modifierGroups: MenuItemModifierGroup[] } {
  const modifierGroups = Array.isArray(item.modifierGroups) ? item.modifierGroups : [];
  return {
    ...item,
    modifierGroups: modifierGroups.map((group) => ({
      ...group,
      options: Array.isArray(group.options) ? group.options : [],
    })),
  };
}
