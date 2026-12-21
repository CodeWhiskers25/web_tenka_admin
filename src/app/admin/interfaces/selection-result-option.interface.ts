import { MenuModifierOption } from './menu-modifier-option.interface';

export interface SelectionResultOption extends MenuModifierOption {
  groupId: number;
  groupName: string;
}
