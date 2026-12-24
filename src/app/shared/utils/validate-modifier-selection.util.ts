import { MODIFIER_SELECTION_MESSAGES } from '../../admin/constants/modifier-selection-messages.constant';
import { MenuItem } from '../../admin/interfaces/menu-item.interface';
import { getActiveModifierOptions } from './get-active-modifier-options.util';
export function validateModifierSelection(item: MenuItem, selectedOptionIds: number[]): string[] {
  const errors: string[] = [];
  const selected = new Set(selectedOptionIds);
  const activeGroups = item.modifierGroups.filter((group) => group.isActive);
  const knownOptionIds = new Set(
    activeGroups.flatMap((group) => getActiveModifierOptions(group).map((option) => option.id)),
  );
  for (const optionId of selected) {
    if (!knownOptionIds.has(optionId)) {
      errors.push(MODIFIER_SELECTION_MESSAGES.unknown(optionId));
    }
  }
  const duplicated = selectedOptionIds.filter((id, index) => selectedOptionIds.indexOf(id) !== index);
  for (const optionId of new Set(duplicated)) {
    errors.push(MODIFIER_SELECTION_MESSAGES.duplicated(optionId));
  }
  for (const group of activeGroups) {
    const count = getActiveModifierOptions(group).filter((option) => selected.has(option.id)).length;
    if (group.isRequired && count < group.minSelection) {
      errors.push(MODIFIER_SELECTION_MESSAGES.min(group.name, group.minSelection));
    }
    if (count > group.maxSelection) {
      errors.push(MODIFIER_SELECTION_MESSAGES.max(group.name, group.maxSelection));
    }
  }
  return errors;
}
