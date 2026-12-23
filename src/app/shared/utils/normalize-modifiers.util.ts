import { MenuItemModifier } from '../../admin/interfaces/menu-item-modifier.interface';
export function normalizeModifiers<T extends { modifiers?: MenuItemModifier[] }>(
  item: T,
): T & { modifiers: MenuItemModifier[] } {
  return { ...item, modifiers: Array.isArray(item.modifiers) ? item.modifiers : [] };
}
