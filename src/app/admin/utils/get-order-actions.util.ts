import { Order } from '../interfaces/order.interface';
import { OrderAccess } from '../interfaces/order-access.interface';
import { OrderActions } from '../interfaces/order-actions.interface';
export const getOrderActions = (
  order: Pick<Order, 'status' | 'voidRequest'>,
  access: OrderAccess,
): OrderActions => {
  const canResolve = order.status === 'VOID_PENDING' && access.canUpdate && access.canResolveVoid;
  const isOwnRequest = access.userName !== null && order.voidRequest?.requestedBy.userName === access.userName;
  return {
    canRequestVoid: order.status === 'OPEN' && access.canUpdate,
    canApproveVoid: canResolve && !isOwnRequest,
    canRejectVoid: canResolve,
  };
};
