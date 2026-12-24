import { MenuItemModifierGroup } from './menu-item-modifier-group.interface';

export interface MenuItem {
  id: number;
  menuCategoryId: number;
  productId: number;
  price: number;
  isActive: boolean;
  modifierGroups: MenuItemModifierGroup[];
}
