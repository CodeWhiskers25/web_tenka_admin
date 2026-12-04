import { InventoryMovementType } from '../type/inventory-movement.type';
import { InventoryReasonType } from '../type/inventory-reason.type';
import { InventoryItem } from './inventory-item.interface';

export interface InventoryMovement {
  id: number;
  reasonType: InventoryReasonType;
  type: InventoryMovementType;
  quantity: string;
  reason: string;
  createdAt: string;
  Inventory: InventoryItem;
}
