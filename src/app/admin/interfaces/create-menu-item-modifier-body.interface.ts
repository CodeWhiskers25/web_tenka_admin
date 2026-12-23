export interface CreateMenuItemModifierBody {
  productId: number;
  price: number;
  minSelection?: number;
  maxSelection?: number;
  isActive?: boolean;
}
