import { OrderVoidActionConfig } from '../interfaces/order-void-action-config.interface';
import { OrderVoidAction } from '../type/order-void-action.type';
export const ORDER_VOID_ACTIONS: Record<OrderVoidAction, OrderVoidActionConfig> = {
  request: {
    path: 'void-request',
    requiresReason: true,
    okText: 'Solicitar anulación',
    okColor: 'var(--color-error)',
    errorMessage: 'No se pudo solicitar la anulación de la orden.',
    confirmMessage: (orderNumber) => `Indica el motivo para solicitar la anulación de la orden ${orderNumber}.`,
  },
  approve: {
    path: 'void-request/approve',
    requiresReason: false,
    okText: 'Aprobar',
    okColor: 'var(--color-error)',
    errorMessage: 'No se pudo aprobar la anulación de la orden.',
    confirmMessage: (orderNumber) => `¿Seguro que deseas aprobar la anulación de la orden ${orderNumber}? Esta acción no se puede deshacer.`,
  },
  reject: {
    path: 'void-request/reject',
    requiresReason: true,
    okText: 'Rechazar',
    okColor: 'var(--color-secondary)',
    errorMessage: 'No se pudo rechazar la anulación de la orden.',
    confirmMessage: (orderNumber) => `Indica el motivo para rechazar la anulación de la orden ${orderNumber}.`,
  },
};
