import * as fc from 'fast-check';
import { CatalogKind } from '../type/catalog-kind.type';
import { shouldShowMissingImageNotice } from './should-show-missing-image-notice.util';

const runs = { numRuns: 100 };

const kindArb: fc.Arbitrary<CatalogKind> = fc.constantFrom<CatalogKind>('category', 'product', 'menu', 'payment_method');
const nonProductKindArb = fc.constantFrom<CatalogKind>('category', 'menu');
const cloneStatusArb = fc.oneof(fc.constant(null), fc.constant(201), fc.integer({ min: 100, max: 599 }));
const imageStatusArb = fc.oneof(fc.constant(null), fc.constant(404), fc.constant(200), fc.integer({ min: 100, max: 599 }));

describe('shouldShowMissingImageNotice', () => {
  it('Feature: catalog-clone-to-branches, Property 15: Aviso de imagen del producto', () => {
    fc.assert(
      fc.property(
        kindArb,
        cloneStatusArb,
        imageStatusArb,
        (kind, cloneStatus, imageStatus) =>
          shouldShowMissingImageNotice(kind, cloneStatus, imageStatus) ===
          (kind === 'product' && cloneStatus === 201 && imageStatus === 404),
      ),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 15: muestra el aviso para producto clonado con imagen no encontrada', () => {
    fc.assert(
      fc.property(fc.constant(null), () => shouldShowMissingImageNotice('product', 201, 404) === true),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 15: no muestra el aviso si la imagen existe, falla o expira', () => {
    fc.assert(
      fc.property(
        imageStatusArb.filter((status) => status !== 404),
        (imageStatus) => shouldShowMissingImageNotice('product', 201, imageStatus) === false,
      ),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 15: no muestra el aviso si el clonado no devolvió 201', () => {
    fc.assert(
      fc.property(
        cloneStatusArb.filter((status) => status !== 201),
        imageStatusArb,
        (cloneStatus, imageStatus) => shouldShowMissingImageNotice('product', cloneStatus, imageStatus) === false,
      ),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 15: no muestra el aviso para categorías ni menús', () => {
    fc.assert(
      fc.property(
        nonProductKindArb,
        cloneStatusArb,
        imageStatusArb,
        (kind, cloneStatus, imageStatus) => shouldShowMissingImageNotice(kind, cloneStatus, imageStatus) === false,
      ),
      runs,
    );
  });
});
