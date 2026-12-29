import { OrderItemModifier } from './order-item-modifier.interface';
export interface OrderItem {
  lineId: string;
  code: string;
  name: string;
  description: string;
  unitMeasure: string;
  basePrice: number;
  modifiers: OrderItemModifier[];
  unitPrice: number;
  quantity: number;
  addedAt: string;
}
