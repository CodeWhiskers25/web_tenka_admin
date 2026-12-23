export interface MenuItemModifier {
  id: number;
  productId: number;
  productName: string;
  price: number;
  minSelection: number;
  maxSelection: number;
  isRequired: boolean;
  isActive: boolean;
}
