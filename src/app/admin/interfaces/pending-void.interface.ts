import { OrderVoidAction } from '../type/order-void-action.type';
import { Order } from './order.interface';
export interface PendingVoid {
  order: Order;
  action: OrderVoidAction;
}
