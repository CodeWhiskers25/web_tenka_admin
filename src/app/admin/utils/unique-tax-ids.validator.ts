import { AbstractControl, FormArray, FormGroup, ValidationErrors } from '@angular/forms';

export function uniqueTaxIdsValidator(control: AbstractControl): ValidationErrors | null {
  const rows = (control as FormArray<FormGroup>).controls;
  const ids = rows.map((row) => String(row.controls['id']?.value ?? '').trim()).filter(Boolean);
  return new Set(ids).size === ids.length ? null : { duplicateTaxId: true };
}
