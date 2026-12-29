import { ORDER_STATUS_LABELS } from '../constants/order-status-labels.constant';
import { OrderFilters } from '../interfaces/order-filters.interface';
import { OrderStatus } from '../type/order-status.type';
const ORDER_STATUSES: readonly string[] = Object.keys(ORDER_STATUS_LABELS);
const ORDER_NUMBER_PATTERN = /^\d+$/;
export const buildOrderFilters = (status: string | number, orderNumber: string): OrderFilters => {
  const filters: OrderFilters = {};
  if (ORDER_STATUSES.includes(String(status))) filters.status = status as OrderStatus;
  const text = orderNumber.trim();
  if (ORDER_NUMBER_PATTERN.test(text)) filters.orderNumber = Number(text);
  return filters;
};
