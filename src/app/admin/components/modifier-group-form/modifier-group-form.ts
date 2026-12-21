import { Component, effect, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { ModifierGroup } from '../../interfaces/modifier-group.interface';
import { ModifierGroupFormValue } from '../../interfaces/modifier-group-form-value.interface';
import { MODIFIER_GROUP_TEXTS } from '../../constants/modifier-group-texts.constant';
import { validateGroupName } from '../../../shared/utils/validate-group-name.util';
@Component({
  selector: 'app-modifier-group-form',
  imports: [ReactiveFormsModule, ButtonCustom, InputCustom, SwitchCustom],
  templateUrl: './modifier-group-form.html',
  styleUrl: './modifier-group-form.scss'
})
export class ModifierGroupForm {
  private fb = new FormBuilder().nonNullable;
  group = input<ModifierGroup | null>(null);
  isSaving = input<boolean>(false);
  serverError = input<string | null>(null);
  submitted = output<ModifierGroupFormValue>();
  cancelled = output<void>();
  readonly texts = MODIFIER_GROUP_TEXTS;
  form = this.fb.group({
    name: [''],
    isActive: [true],
  });
  constructor() {
    effect(() => {
      const group = this.group();
      this.form.reset({ name: group?.name ?? '', isActive: group?.isActive ?? true });
    });
  }
  get isEditMode(): boolean {
    return this.group() !== null;
  }
  nameError(): string | null {
    return this.serverError() ?? (this.form.controls.name.touched ? validateGroupName(this.form.controls.name.value) : null);
  }
  onSubmit(): void {
    this.form.controls.name.markAsTouched();
    if (this.isSaving() || validateGroupName(this.form.controls.name.value) !== null) return;
    const { name, isActive } = this.form.getRawValue();
    this.submitted.emit({ name: name.trim(), isActive });
  }
}
