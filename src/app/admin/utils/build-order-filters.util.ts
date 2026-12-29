import { OrderFilters } from '../interfaces/order-filters.interface';
import { OrderStatus } from '../type/order-status.type';
const ORDER_STATUSES: readonly string[] = ['OPEN', 'CLOSED', 'VOIDED'];
const ORDER_NUMBER_PATTERN = /^\d+$/;
export const buildOrderFilters = (status: string | number, orderNumber: string): OrderFilters => {
  const filters: OrderFilters = {};
  if (ORDER_STATUSES.includes(String(status))) filters.status = status as OrderStatus;
  const text = orderNumber.trim();
  if (ORDER_NUMBER_PATTERN.test(text)) filters.orderNumber = Number(text);
  return filters;
};
