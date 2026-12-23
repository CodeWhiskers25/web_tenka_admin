import { FormControl, FormGroup } from '@angular/forms';
import { selectionRangeValidator } from './selection-range.validator';
describe('selectionRangeValidator', () => {
  const build = (min: number | null, max: number | null) =>
    new FormGroup(
      { min: new FormControl(min), max: new FormControl(max) },
      { validators: selectionRangeValidator('min', 'max') },
    );
  it('es inválido cuando el máximo es menor que el mínimo', () => {
    expect(build(3, 1).errors).toEqual({ selectionRange: { min: 3, max: 1 } });
  });
  it('es válido cuando el máximo es igual o mayor', () => {
    expect(build(1, 1).errors).toBeNull();
    expect(build(0, 3).errors).toBeNull();
  });
  it('ignora valores vacíos', () => {
    expect(build(null, 1).errors).toBeNull();
    expect(build(2, null).errors).toBeNull();
  });
});
