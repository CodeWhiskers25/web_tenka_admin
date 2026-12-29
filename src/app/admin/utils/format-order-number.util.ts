import { Order } from '../interfaces/order.interface';
export const formatOrderNumber = (order: Pick<Order, 'orderNumber' | 'splitSequence'>): string =>
  order.splitSequence > 0 ? `${order.orderNumber}-${order.splitSequence}` : String(order.orderNumber);
