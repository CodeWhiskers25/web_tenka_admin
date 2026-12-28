import { CatalogKind } from '../type/catalog-kind.type';

export const CLONE_SCOPE_TEXT: Record<CatalogKind, string> = {
  category:
    'Se copiarán la categoría y únicamente sus productos activos. Los productos inactivos no se copiarán.',
  product:
    'Se copiarán el producto, su categoría, únicamente sus componentes activos y su imagen. Los componentes inactivos no se copiarán.',
  menu: 'Se copiarán el menú, todas sus categorías de menú y todos sus ítems, junto con los productos y las categorías de producto a los que hace referencia cada ítem.',
  payment_method:
    'Se copiará el método de pago con su nombre y estado.',
};
