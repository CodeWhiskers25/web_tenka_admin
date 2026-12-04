import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function idsCountValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const count = Array.isArray(control.value) ? control.value.length : 0;
    return count >= min && count <= max ? null : { idsCount: { min, max, count } };
  };
}
