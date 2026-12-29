import { Order } from './order.interface';
export interface OrderResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  orders: Order[];
}
