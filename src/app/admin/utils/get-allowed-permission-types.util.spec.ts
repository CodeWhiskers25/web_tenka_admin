import * as fc from 'fast-check';
import { getAllowedPermissionTypes } from './get-allowed-permission-types.util';
import { PERMISSION_TYPE_OPTIONS } from '../constants/permission-type-options.constant';

const CLONE_MODULES = ['category_clone', 'product_clone', 'menu_clone'];

describe('getAllowedPermissionTypes', () => {
  it('Feature: catalog-clone-to-branches, Property 7: Tipos de permiso permitidos por módulo (módulos de clonación)', () => {
    fc.assert(
      fc.property(fc.constantFrom(...CLONE_MODULES), (moduleName) => {
        expect(getAllowedPermissionTypes(moduleName)).toEqual(['C']);
      }),
      { numRuns: 100 },
    );
  });

  it('Feature: catalog-clone-to-branches, Property 7: Tipos de permiso permitidos por módulo (otros módulos)', () => {
    fc.assert(
      fc.property(
        fc.string().filter((name) => !CLONE_MODULES.includes(name)),
        (moduleName) => {
          expect(getAllowedPermissionTypes(moduleName)).toEqual(
            PERMISSION_TYPE_OPTIONS.map((option) => option.value),
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});
