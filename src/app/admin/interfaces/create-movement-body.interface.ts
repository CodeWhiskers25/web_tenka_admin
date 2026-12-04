import { InventoryMovementType } from '../type/inventory-movement.type';
import { InventoryReasonType } from '../type/inventory-reason.type';

export interface CreateMovementBody {
  inventoryId: number;
  type: InventoryMovementType;
  quantity: number;
  reason: string;
  reasonType: InventoryReasonType;
}
