import { CatalogKind } from '../type/catalog-kind.type';
export const CATALOG_URL_SEGMENT: Record<CatalogKind, string> = {
  category: 'category',
  product: 'product',
  menu: 'menu',
  payment_method: 'payment-method',
};
