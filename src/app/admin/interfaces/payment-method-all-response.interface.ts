import { PaymentMethod } from './payment-method.interface';

export interface PaymentMethodAllResponse {
  total: number;
  paymentMethods: PaymentMethod[];
}
