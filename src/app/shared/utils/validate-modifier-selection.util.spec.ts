import { MODIFIER_SELECTION_MESSAGES } from '../../admin/constants/modifier-selection-messages.constant';
import { buildSandwichItem } from '../testing/build-sandwich-item';
import { validateModifierSelection } from './validate-modifier-selection.util';
describe('validateModifierSelection', () => {
  it('acepta la selección del Sandwich', () => {
    expect(validateModifierSelection(buildSandwichItem(), [1, 2, 7, 8, 10])).toEqual([]);
  });
  it('rechaza 4 verduras con máximo 3', () => {
    expect(validateModifierSelection(buildSandwichItem(), [1, 2, 3, 4])).toEqual([
      MODIFIER_SELECTION_MESSAGES.max('Verduras', 3),
    ]);
  });
  it('exige el mínimo en un grupo obligatorio', () => {
    const item = buildSandwichItem();
    Object.assign(item.modifierGroups[0], { minSelection: 1, isRequired: true });
    expect(validateModifierSelection(item, [8])).toEqual([MODIFIER_SELECTION_MESSAGES.min('Verduras', 1)]);
  });
  it('no exige el mínimo si el grupo no es obligatorio', () => {
    const item = buildSandwichItem();
    item.modifierGroups[0].minSelection = 2;
    expect(validateModifierSelection(item, [])).toEqual([]);
  });
  it('ignora grupos inactivos al exigir el mínimo', () => {
    const item = buildSandwichItem();
    Object.assign(item.modifierGroups[0], { minSelection: 1, isRequired: true, isActive: false });
    expect(validateModifierSelection(item, [])).toEqual([]);
  });
  it('rechaza opciones repetidas', () => {
    expect(validateModifierSelection(buildSandwichItem(), [8, 8])).toEqual([
      MODIFIER_SELECTION_MESSAGES.duplicated(8),
    ]);
  });
  it('rechaza opciones que no pertenecen a un grupo activo', () => {
    const item = buildSandwichItem();
    item.modifierGroups[2].isActive = false;
    expect(validateModifierSelection(item, [8, 99])).toEqual([
      MODIFIER_SELECTION_MESSAGES.unknown(8),
      MODIFIER_SELECTION_MESSAGES.unknown(99),
    ]);
  });
  it('no cuenta opciones inactivas', () => {
    const item = buildSandwichItem();
    item.modifierGroups[0].options[3].isActive = false;
    expect(validateModifierSelection(item, [1, 2, 3])).toEqual([]);
  });
});
