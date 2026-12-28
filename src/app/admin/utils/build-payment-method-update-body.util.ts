import { PaymentMethod } from '../interfaces/payment-method.interface';
import { UpdatePaymentMethodBody } from '../interfaces/update-payment-method-body.interface';

export const buildPaymentMethodUpdateBody = (
  original: Pick<PaymentMethod, 'name' | 'isActive'>,
  current: UpdatePaymentMethodBody,
): UpdatePaymentMethodBody => {
  const body: UpdatePaymentMethodBody = {};
  if (current.name !== undefined && current.name !== original.name) {
    body.name = current.name;
  }
  if (current.isActive !== undefined && current.isActive !== original.isActive) {
    body.isActive = current.isActive;
  }
  return body;
};
