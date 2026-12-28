import { Component, computed, effect, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { getControl } from '../../../shared/utils/form-utils';
import { PAYMENT_METHOD_NAME_ERROR_MESSAGES } from '../../constants/payment-method-name-error-messages.constant';
import { CreatePaymentMethodBody } from '../../interfaces/create-payment-method-body.interface';
import { PaymentMethod } from '../../interfaces/payment-method.interface';
import { UpdatePaymentMethodBody } from '../../interfaces/update-payment-method-body.interface';
import { buildPaymentMethodUpdateBody } from '../../utils/build-payment-method-update-body.util';
import { normalizePaymentMethodName } from '../../utils/normalize-payment-method-name.util';
import { paymentMethodNameValidator } from '../../utils/payment-method-name.validator';

@Component({
  selector: 'app-payment-method-form',
  imports: [ReactiveFormsModule, InputCustom, ButtonCustom],
  templateUrl: './payment-method-form.html',
})
export class PaymentMethodForm {
  private fb = inject(FormBuilder);

  method      = input<PaymentMethod | null>(null);
  isSaving    = input(false);
  serverError = input<string | null>(null);

  submitted = output<CreatePaymentMethodBody | UpdatePaymentMethodBody>();
  cancelled = output<void>();

  form = this.fb.group({
    name: ['', paymentMethodNameValidator],
  });

  nameControl = getControl(this.form, 'name');

  private nameEvents = toSignal(this.nameControl.events);

  isEditMode = computed(() => this.method() !== null);

  nameError = computed(() => {
    this.nameEvents();
    const errors = this.nameControl.errors;
    if (!this.nameControl.touched || !errors) return null;
    return PAYMENT_METHOD_NAME_ERROR_MESSAGES[Object.keys(errors)[0]] ?? null;
  });

  constructor() {
    effect(() => {
      this.form.reset({ name: this.method()?.name ?? '' });
    });
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const name = normalizePaymentMethodName(this.nameControl.value);
    const original = this.method();
    if (!original) {
      this.submitted.emit({ name });
      return;
    }
    const body = buildPaymentMethodUpdateBody(original, { name });
    if (Object.keys(body).length === 0) {
      this.cancelled.emit();
      return;
    }
    this.submitted.emit(body);
  }

  onCancel() {
    this.cancelled.emit();
  }
}
