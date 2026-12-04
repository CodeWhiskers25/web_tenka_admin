import { InventoryMovementType } from '../type/inventory-movement.type';
import { InventoryReasonType } from '../type/inventory-reason.type';

export interface InventoryHistoryParams {
  page?: number;
  limit?: number;
  type?: InventoryMovementType | '';
  reasonType?: InventoryReasonType | '';
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}
