import * as fc from 'fast-check';
import { Permission } from '../interfaces/permission.interface';
import { CatalogKind } from '../type/catalog-kind.type';
import { CATALOG_CLONE_MODULE } from '../constants/catalog-clone-module.constant';
import { canShowCloneAction } from './can-show-clone-action.util';

const kindArb = fc.constantFrom<CatalogKind>('category', 'product', 'menu', 'payment_method');
const moduleNameArb = fc.constantFrom(
  'category',
  'product',
  'menu',
  'category_clone',
  'product_clone',
  'menu_clone',
  'branch',
  'inventory',
);
const permissionArb: fc.Arbitrary<Permission> = fc.record({
  module: moduleNameArb,
  type: fc.uniqueArray(fc.constantFrom('C', 'R', 'U', 'D'), { maxLength: 4 }),
});
const permissionsArb = fc.array(permissionArb, { maxLength: 12 });
const branchCountArb = fc.integer({ min: 0, max: 20 });

const baseModules = ['category', 'product', 'menu'];

describe('canShowCloneAction', () => {
  it('Feature: catalog-clone-to-branches, Property 6: Visibilidad de "Enviar a sucursal"', () => {
    fc.assert(
      fc.property(permissionsArb, kindArb, branchCountArb, (permissions, kind, branchCount) => {
        const cloneModule = CATALOG_CLONE_MODULE[kind];
        const hasCreate = permissions.some(
          (permission) => permission.module === cloneModule && permission.type.includes('C'),
        );
        const result = canShowCloneAction(permissions, kind, branchCount);

        const withoutBase = permissions.filter(
          (permission) => !baseModules.includes(permission.module),
        );
        const withFullBase: Permission[] = [
          ...withoutBase,
          ...baseModules.map((module) => ({ module, type: ['C', 'R', 'U', 'D'] })),
        ];

        expect(result).toBe(hasCreate && branchCount >= 1);
        expect(canShowCloneAction(withoutBase, kind, branchCount)).toBe(result);
        expect(canShowCloneAction(withFullBase, kind, branchCount)).toBe(result);
        if (branchCount === 0 || !hasCreate) {
          expect(result).toBeFalse();
        }
      }),
      { numRuns: 200 },
    );
  });
});
