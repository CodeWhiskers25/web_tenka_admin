import { MenuModifierOption } from './menu-modifier-option.interface';
import { ProductModifier } from './product-modifier.interface';

export type MenuItemModifier = ProductModifier<MenuModifierOption>;
