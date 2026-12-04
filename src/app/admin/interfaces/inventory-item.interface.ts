import { InventoryProduct } from './inventory-product.interface';

export interface InventoryItem {
  id: number;
  stock: string;
  minStock: string;
  isActive: boolean;
  product: InventoryProduct;
}
