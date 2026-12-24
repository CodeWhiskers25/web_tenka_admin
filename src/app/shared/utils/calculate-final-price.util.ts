import { MenuItem } from '../../admin/interfaces/menu-item.interface';
import { getActiveModifierOptions } from './get-active-modifier-options.util';
export function calculateFinalPrice(item: MenuItem, selectedOptionIds: number[]): number {
  const selected = new Set(selectedOptionIds);
  const total = item.modifierGroups
    .filter((group) => group.isActive)
    .flatMap(getActiveModifierOptions)
    .filter((option) => selected.has(option.id))
    .reduce((sum, option) => sum + option.price, item.price);
  return Math.round(total * 100) / 100;
}
