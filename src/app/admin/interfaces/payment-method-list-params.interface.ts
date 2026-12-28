import { PaymentMethodFilters } from './payment-method-filters.interface';

export interface PaymentMethodListParams {
  page: number;
  limit: number;
  filters: PaymentMethodFilters;
}
