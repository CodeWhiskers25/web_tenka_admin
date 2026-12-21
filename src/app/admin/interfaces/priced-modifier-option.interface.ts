import { ModifierOption } from './modifier-option.interface';

export interface PricedModifierOption extends ModifierOption {
  extraPrice?: number;
}
