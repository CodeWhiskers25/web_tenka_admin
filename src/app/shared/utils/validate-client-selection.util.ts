import { ProductModifier } from '../../admin/interfaces/product-modifier.interface';

export function validateClientSelection(
  groups: ProductModifier[],
  selectedOptionIds: number[],
): Record<number, string> {
  const selected = new Set(selectedOptionIds);
  const errors: Record<number, string> = {};
  for (const group of groups) {
    const count = group.options.filter((option) => selected.has(option.id)).length;
    if (count < group.minSelection) {
      errors[group.groupId] = `Selecciona al menos ${group.minSelection} opción(es) en ${group.groupName}`;
    } else if (count > group.maxSelection) {
      errors[group.groupId] = `Selecciona máximo ${group.maxSelection} opción(es) en ${group.groupName}`;
    }
  }
  return errors;
}
