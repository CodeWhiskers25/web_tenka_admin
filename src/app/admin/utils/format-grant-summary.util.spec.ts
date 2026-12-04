import * as fc from 'fast-check';
import { ActiveApplication } from '../interfaces/active-application.interface';
import { ModuleApp } from '../interfaces/module-app.interface';
import { RolePermission } from '../interfaces/role-permission.interface';
import { PermissionType } from '../type/permission-type.type';
import { formatGrantSummary } from './format-grant-summary.util';
import { getApplicationLabel } from './get-application-label.util';
import { getModuleLabel } from './get-module-label.util';

const moduleArbitrary: fc.Arbitrary<ModuleApp> = fc.record({
  id: fc.integer({ min: 1, max: 8 }),
  appId: fc.integer({ min: 1, max: 8 }),
  name: fc.string(),
  description: fc.string(),
  isActive: fc.boolean(),
  isDelete: fc.boolean(),
});

const applicationArbitrary: fc.Arbitrary<ActiveApplication> = fc.record({
  id: fc.integer({ min: 1, max: 8 }),
  name: fc.string(),
  description: fc.string(),
  isActive: fc.boolean(),
  isDelete: fc.boolean(),
});

const permissionArbitrary: fc.Arbitrary<
  Pick<RolePermission, 'moduleId' | 'moduleName' | 'permissionType'>
> = fc.record({
  moduleId: fc.integer({ min: 1, max: 10 }),
  moduleName: fc.oneof(fc.string(), fc.constant(null)),
  permissionType: fc.constantFrom<PermissionType>('C', 'R', 'U', 'D', 'CRUD'),
});

describe('formatGrantSummary', () => {
  it('Feature: roles-module-refinements, Property 7: Formato del resumen de permisos', () => {
    fc.assert(
      fc.property(
        permissionArbitrary,
        fc.array(moduleArbitrary, { maxLength: 8 }),
        fc.array(applicationArbitrary, { maxLength: 8 }),
        (permission, modules, applications) => {
          const application = getApplicationLabel(permission.moduleId, modules, applications);
          const expected = `${application} / ${getModuleLabel(permission)} (${permission.permissionType})`;
          expect(formatGrantSummary(permission, modules, applications)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});
