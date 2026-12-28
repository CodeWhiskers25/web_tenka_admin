import { AbstractControl, ValidationErrors } from '@angular/forms';

import { PAYMENT_METHOD_NAME_MAX_LENGTH } from '../constants/payment-method-name-max-length.constant';
import { normalizePaymentMethodName } from './normalize-payment-method-name.util';

export function paymentMethodNameValidator(control: AbstractControl): ValidationErrors | null {
  const name = normalizePaymentMethodName(String(control.value ?? ''));
  if (!name) return { required: true };
  if (name.length > PAYMENT_METHOD_NAME_MAX_LENGTH) {
    return { maxlength: { requiredLength: PAYMENT_METHOD_NAME_MAX_LENGTH, actualLength: name.length } };
  }
  return null;
}
