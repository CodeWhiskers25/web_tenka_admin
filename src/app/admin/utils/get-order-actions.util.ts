import { Order } from '../interfaces/order.interface';
import { OrderAccess } from '../interfaces/order-access.interface';
import { OrderActions } from '../interfaces/order-actions.interface';
export const getOrderActions = (order: Pick<Order, 'status'>, access: OrderAccess): OrderActions => ({
  canVoid: order.status === 'OPEN' && access.canUpdate,
});
