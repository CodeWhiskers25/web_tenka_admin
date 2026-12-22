import { ProductType } from '../interfaces/product-type.type';

const PRODUCT_TYPES: readonly ProductType[] = ['product', 'component', 'modifier'];

export function toProductType(value: string | number): ProductType {
  return PRODUCT_TYPES.find((type) => type === value) ?? 'product';
}
