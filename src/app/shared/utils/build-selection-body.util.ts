import { ValidateSelectionBody } from '../../admin/interfaces/validate-selection-body.interface';

export function buildSelectionBody(selectedOptionIds: number[]): ValidateSelectionBody {
  return { optionIds: [...selectedOptionIds] };
}
