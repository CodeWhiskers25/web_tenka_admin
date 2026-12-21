import { MenuItemModifier } from './menu-item-modifier.type';

export interface MenuItem {
  id: number;
  menuCategoryId: number;
  productId: number;
  price: number;
  isActive: boolean;
  modifiers: MenuItemModifier[];
}
