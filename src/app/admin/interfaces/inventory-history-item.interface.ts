import { InventoryMovementType } from '../type/inventory-movement.type';
import { InventoryReasonType } from '../type/inventory-reason.type';
import { InventoryHistoryUser } from './inventory-history-user.interface';
import { InventoryHistoryProduct } from './inventory-history-product.interface';

export interface InventoryHistoryItem {
  _id: string;
  companyId: number;
  user: InventoryHistoryUser;
  product: InventoryHistoryProduct;
  quantity: number;
  type: InventoryMovementType;
  reasonType: InventoryReasonType;
  reason: string;
  createdAt: string;
  updatedAt: string;
}
