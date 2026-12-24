import { MenuItemModifier } from '../../admin/interfaces/menu-item-modifier.interface';
import { getModifierQuantity } from './get-modifier-quantity.util';

export function calculateFinalPrice(
  itemPrice: number,
  modifiers: MenuItemModifier[],
  quantities: Record<number, number>,
): number {
  const total = modifiers
    .filter((m) => m.isActive)
    .reduce((sum, m) => sum + m.price * getModifierQuantity(quantities, m.id), itemPrice);
  return Math.round(total * 100) / 100;
}
