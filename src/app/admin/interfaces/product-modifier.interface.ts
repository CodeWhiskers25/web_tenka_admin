import { ModifierOption } from './modifier-option.interface';

export interface ProductModifier<TOption extends ModifierOption = ModifierOption> {
  assignmentId: number;
  groupId: number;
  groupName: string;
  minSelection: number;
  maxSelection: number;
  isRequired: boolean;
  options: TOption[];
}
