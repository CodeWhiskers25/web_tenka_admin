import { PaymentMethodScope } from '../type/payment-method-scope.type';

export interface PaymentMethodFilters {
  search?: string;
  isActive?: boolean;
  scope?: PaymentMethodScope;
}
