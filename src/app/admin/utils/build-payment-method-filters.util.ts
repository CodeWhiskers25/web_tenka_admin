import { PaymentMethodFilters } from '../interfaces/payment-method-filters.interface';
import { PaymentMethodScope } from '../type/payment-method-scope.type';

export const buildPaymentMethodFilters = (
  search: string,
  status: string | number,
  scope: string | number,
): PaymentMethodFilters => {
  const filters: PaymentMethodFilters = {};
  if (search.trim()) filters.search = search;
  if (status === 'true' || status === 'false') filters.isActive = status === 'true';
  if (scope === 'global' || scope === 'own') filters.scope = scope as PaymentMethodScope;
  return filters;
};
