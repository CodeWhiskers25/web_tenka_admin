import { SelectionResultOption } from './selection-result-option.interface';

export interface SelectionResult {
  menuItemId: number;
  basePrice: number;
  extrasTotal: number;
  finalPrice: number;
  options: SelectionResultOption[];
}
