import { OrderStatus } from '../type/order-status.type';
import { OrderCustomer } from './order-customer.interface';
import { OrderItem } from './order-item.interface';
import { OrderPayment } from './order-payment.interface';
import { OrderTable } from './order-table.interface';
import { OrderTax } from './order-tax.interface';
import { OrderUser } from './order-user.interface';
export interface Order {
  id: string;
  orderNumber: number;
  splitSequence: number;
  originOrderId: string | null;
  status: OrderStatus;
  table: OrderTable | null;
  items: OrderItem[];
  tip: number;
  taxes: OrderTax[];
  payments: OrderPayment[];
  openedBy: OrderUser;
  openedFrom: OrderUser;
  closedBy: OrderUser | null;
  closedFrom: OrderUser | null;
  customer: OrderCustomer | null;
  subtotal: number;
  total: number;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
