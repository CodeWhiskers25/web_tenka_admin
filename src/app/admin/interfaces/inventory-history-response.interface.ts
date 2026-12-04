import { Response } from './response.interface';
import { InventoryHistoryItem } from './inventory-history-item.interface';

export interface InventoryHistoryResponse extends Response {
  inventoryHistory: InventoryHistoryItem[];
}
