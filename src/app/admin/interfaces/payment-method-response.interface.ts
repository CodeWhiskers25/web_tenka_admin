import { PaymentMethod } from './payment-method.interface';

export interface PaymentMethodResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  paymentMethods: PaymentMethod[];
}
