import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { SelectOption } from '../../../shared/interfaces/select-option.interface';
import { parseNumericInput } from '../../../shared/utils/parse-numeric-input.util';
import { validateSelectionLimits } from '../../../shared/utils/validate-selection-limits.util';
import { PRODUCT_MODIFIER_TEXTS } from '../../constants/product-modifier-texts.constant';
import { CreateAssignmentBody } from '../../interfaces/create-assignment-body.interface';
import { ModifierGroup } from '../../interfaces/modifier-group.interface';
import { ProductModifier } from '../../interfaces/product-modifier.interface';
import { toSentenceCase } from '../../../shared/utils/to-sentence-case.util';

@Component({
  selector: 'app-product-modifier-form',
  imports: [ReactiveFormsModule, AlertCustom, ButtonCustom, InputCustom, SelectCustom],
  templateUrl: './product-modifier-form.html',
  styleUrl: './product-modifier-form.scss'
})
export class ProductModifierForm {
  groups = input<ModifierGroup[]>([]);
  assignment = input<ProductModifier | null>(null);
  isSaving = input<boolean>(false);
  errors = input<string[]>([]);

  submitted = output<CreateAssignmentBody>();
  cancelled = output<void>();

  readonly texts = PRODUCT_MODIFIER_TEXTS;

  form = new FormGroup({
    modifierGroupId: new FormControl<number | null>(null),
    minSelection: new FormControl<number | string | null>(0),
    maxSelection: new FormControl<number | string | null>(1),
  });

  validationErrors = signal<string[]>([]);
  isEditMode = computed(() => this.assignment() !== null);
  groupOptions = computed<SelectOption[]>(() =>
    this.groups().map((group) => ({ value: group.id, label: toSentenceCase(group.name) })),
  );
  visibleErrors = computed(() => [...this.validationErrors(), ...this.errors()]);

  constructor() {
    effect(() => {
      const assignment = this.assignment();
      this.validationErrors.set([]);
      this.form.reset({
        modifierGroupId: assignment?.groupId ?? null,
        minSelection: assignment?.minSelection ?? 0,
        maxSelection: assignment?.maxSelection ?? 1,
      });
    });
  }

  onSubmit(): void {
    if (this.isSaving()) return;
    const groupId = this.form.controls.modifierGroupId.value;
    const min = parseNumericInput(this.form.controls.minSelection.value);
    const max = parseNumericInput(this.form.controls.maxSelection.value);
    const errors = this.collectErrors(groupId, min, max);
    this.validationErrors.set(errors);
    if (errors.length > 0 || groupId === null) return;
    this.submitted.emit({ modifierGroupId: groupId, minSelection: min, maxSelection: max });
  }

  private collectErrors(groupId: number | null, min: number, max: number): string[] {
    if (groupId === null) return [this.texts.groupRequired];
    const limitsError = validateSelectionLimits(min, max, this.activeOptionCount(groupId));
    return limitsError === null ? [] : [limitsError];
  }

  private activeOptionCount(groupId: number): number {
    return this.groups().find((group) => group.id === groupId)?.options.length
      ?? this.assignment()?.options.length
      ?? 0;
  }
}
