import { OrderStatus } from '../type/order-status.type';
export interface OrderFilters {
  status?: OrderStatus;
  orderNumber?: number;
}
