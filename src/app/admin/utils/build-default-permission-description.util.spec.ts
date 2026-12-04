import * as fc from 'fast-check';
import { PERMISSION_ACTION_LABELS } from '../constants/permission-action-labels.constant';
import { PermissionType } from '../type/permission-type.type';
import { buildDefaultPermissionDescription } from './build-default-permission-description.util';

const MAX_DESCRIPTION_LENGTH = 255;

const permissionTypeArb = fc.constantFrom<PermissionType>('C', 'R', 'U', 'D', 'CRUD');

const moduleNameArb = fc.oneof(
  fc.constant(''),
  fc.string({ maxLength: 60 }),
  fc.string({ minLength: 256, maxLength: 400 }),
);

describe('buildDefaultPermissionDescription', () => {
  it('Feature: roles-module-refinements, Property 4: La descripción por defecto es válida', () => {
    fc.assert(
      fc.property(moduleNameArb, permissionTypeArb, (moduleName, type) => {
        const description = buildDefaultPermissionDescription(moduleName, type);

        expect(description.length).toBeGreaterThan(0);
        expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
        expect(description).toContain(PERMISSION_ACTION_LABELS[type]);
      }),
      { numRuns: 100 },
    );
  });
});
