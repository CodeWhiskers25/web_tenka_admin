import { OrderFilters } from './order-filters.interface';
export interface OrderListParams {
  page: number;
  limit: number;
  filters: OrderFilters;
}
