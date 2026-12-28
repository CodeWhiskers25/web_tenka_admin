import { CatalogKind } from '../type/catalog-kind.type';

export const CATALOG_BASE_MODULE: Record<CatalogKind, string> = {
  category: 'category',
  product: 'product',
  menu: 'menu',
  payment_method: 'payment_method',
};
