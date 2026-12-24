import { MenuItemModifierGroup } from '../../admin/interfaces/menu-item-modifier-group.interface';
import { MenuItemModifierOption } from '../../admin/interfaces/menu-item-modifier-option.interface';
export function getActiveModifierOptions(group: MenuItemModifierGroup): MenuItemModifierOption[] {
  return group.options.filter((option) => option.isActive);
}
