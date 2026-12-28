import { HttpParams } from '@angular/common/http';

import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { PAYMENT_METHOD_NAME_MAX_LENGTH } from '../constants/payment-method-name-max-length.constant';
import { PaymentMethodFilters } from '../interfaces/payment-method-filters.interface';
import { normalizePaymentMethodName } from './normalize-payment-method-name.util';

export function buildPaymentMethodParams(
  filters?: PaymentMethodFilters,
  paging?: { page: number; limit: number },
): HttpParams {
  const search = normalizePaymentMethodName(filters?.search ?? '').slice(
    0,
    PAYMENT_METHOD_NAME_MAX_LENGTH,
  );
  let params = paging ? buildPagedParams(paging.page, paging.limit, search) : new HttpParams();
  if (!paging && search) params = params.set('search', search);
  if (filters?.isActive !== undefined && filters.isActive !== null) {
    params = params.set('isActive', filters.isActive);
  }
  if (filters?.scope) params = params.set('scope', filters.scope);
  return params;
}
