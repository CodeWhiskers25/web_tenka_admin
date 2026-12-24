import { MODIFIER_SELECTION_MESSAGES } from '../../admin/constants/modifier-selection-messages.constant';
import { MenuItemModifier } from '../../admin/interfaces/menu-item-modifier.interface';
import { getModifierQuantity } from './get-modifier-quantity.util';

export function validateModifierSelection(
  modifiers: MenuItemModifier[],
  quantities: Record<number, number>,
): Record<number, string> {
  const errors: Record<number, string> = {};
  for (const modifier of modifiers.filter((m) => m.isActive)) {
    const quantity = getModifierQuantity(quantities, modifier.id);
    if (modifier.isRequired && quantity < modifier.minSelection) {
      errors[modifier.id] = MODIFIER_SELECTION_MESSAGES.min(modifier.productName, modifier.minSelection);
    } else if (quantity > modifier.maxSelection) {
      errors[modifier.id] = MODIFIER_SELECTION_MESSAGES.max(modifier.productName, modifier.maxSelection);
    }
  }
  return errors;
}
