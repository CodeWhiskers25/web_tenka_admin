import { Response } from './response.interface';
import { InventoryItem } from './inventory-item.interface';

export interface InventoryResponse extends Response {
  products: InventoryItem[];
}
