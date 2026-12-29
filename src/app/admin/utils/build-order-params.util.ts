import { HttpParams } from '@angular/common/http';
import { OrderFilters } from '../interfaces/order-filters.interface';
export function buildOrderParams(
  filters: OrderFilters | undefined,
  paging: { page: number; limit: number },
): HttpParams {
  let params = new HttpParams().set('page', paging.page).set('limit', paging.limit);
  if (filters?.status) params = params.set('status', filters.status);
  if (filters?.orderNumber !== undefined) params = params.set('orderNumber', filters.orderNumber);
  return params;
}
