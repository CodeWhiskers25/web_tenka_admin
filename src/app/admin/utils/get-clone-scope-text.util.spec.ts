import * as fc from 'fast-check';
import { CatalogKind } from '../type/catalog-kind.type';
import { getCloneScopeText } from './get-clone-scope-text.util';

const validKinds: CatalogKind[] = ['category', 'product', 'menu', 'payment_method'];

const expectedTexts: Record<CatalogKind, string> = {
  category:
    'Se copiarán la categoría y únicamente sus productos activos. Los productos inactivos no se copiarán.',
  product:
    'Se copiarán el producto, su categoría, únicamente sus componentes activos y su imagen. Los componentes inactivos no se copiarán.',
  menu: 'Se copiarán el menú, todas sus categorías de menú y todos sus ítems, junto con los productos y las categorías de producto a los que hace referencia cada ítem.',
  payment_method: 'Se copiará el método de pago con su nombre y estado.',
};

const kindArb = fc.constantFrom<CatalogKind>(...validKinds);
const invalidKindArb = fc
  .oneof(
    fc.string(),
    fc.constantFrom('', 'Category', 'PRODUCT', ' menu', 'menu ', 'toString', 'constructor', '__proto__', 'hasOwnProperty'),
  )
  .filter((value) => !validKinds.includes(value as CatalogKind));

describe('getCloneScopeText', () => {
  it('Feature: catalog-clone-to-branches, Property 16: Texto de alcance por tipo', () => {
    fc.assert(
      fc.property(kindArb, invalidKindArb, (kind, invalidKind) => {
        const text = getCloneScopeText(kind);

        expect(text).toBe(expectedTexts[kind]);
        expect(text!.length).toBeGreaterThan(0);
        expect(getCloneScopeText(invalidKind)).toBeNull();
      }),
      { numRuns: 200 },
    );
  });
});
