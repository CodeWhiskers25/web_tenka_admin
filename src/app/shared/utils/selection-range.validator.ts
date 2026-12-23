import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
export function selectionRangeValidator(minKey: string, maxKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const min = group.get(minKey)?.value;
    const max = group.get(maxKey)?.value;
    if (min === null || min === undefined || min === '' || max === null || max === undefined || max === '') return null;
    return Number(max) >= Number(min) ? null : { selectionRange: { min: Number(min), max: Number(max) } };
  };
}
