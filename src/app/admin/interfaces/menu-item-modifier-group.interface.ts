import { MenuItemModifierOption } from './menu-item-modifier-option.interface';

export interface MenuItemModifierGroup {
  id: number;
  name: string;
  minSelection: number;
  maxSelection: number;
  isRequired: boolean;
  isActive: boolean;
  options: MenuItemModifierOption[];
}
