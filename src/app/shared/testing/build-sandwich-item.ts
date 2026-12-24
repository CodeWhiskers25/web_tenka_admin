import { MenuItem } from '../../admin/interfaces/menu-item.interface';
import { MenuItemModifierGroup } from '../../admin/interfaces/menu-item-modifier-group.interface';
const group = (
  id: number,
  name: string,
  maxSelection: number,
  options: [number, string, number][],
): MenuItemModifierGroup => ({
  id,
  name,
  minSelection: 0,
  maxSelection,
  isRequired: false,
  isActive: true,
  options: options.map(([optionId, productName, price]) => ({
    id: optionId,
    productId: 300 + optionId,
    productName,
    price,
    isActive: true,
  })),
});
export function buildSandwichItem(): MenuItem {
  return {
    id: 21,
    menuCategoryId: 12,
    productId: 200,
    price: 20000,
    isActive: true,
    modifierGroups: [
      group(1, 'Verduras', 3, [
        [1, 'Tomate', 0],
        [2, 'Cebolla', 0],
        [3, 'Pepino', 0],
        [4, 'Lechuga', 0],
        [5, 'Pimentón', 0],
      ]),
      group(2, 'Salsas', 10, [
        [6, 'Salsa de tomate', 0],
        [7, 'Mayonesa', 0],
      ]),
      group(3, 'Adiciones', 3, [
        [8, 'Tocineta', 5000],
        [9, 'Maíz', 10000],
        [10, 'Queso', 5000],
      ]),
    ],
  };
}
