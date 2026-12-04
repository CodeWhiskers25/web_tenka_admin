import * as fc from 'fast-check';
import { RolePermission } from '../interfaces/role-permission.interface';
import { PermissionType } from '../type/permission-type.type';
import { buildPermissionKey } from './build-permission-key.util';
import { diffPermissionGrants } from './diff-permission-grants.util';

const permissionTypeArb = fc.constantFrom<PermissionType>('C', 'R', 'U', 'D', 'CRUD');
const moduleIdArb = fc.integer({ min: 1, max: 6 });
const keyArb = fc
  .tuple(moduleIdArb, permissionTypeArb)
  .map(([moduleId, type]) => buildPermissionKey(moduleId, type));

const existingArb = fc
  .uniqueArray(fc.tuple(moduleIdArb, permissionTypeArb, fc.boolean()), {
    selector: ([moduleId, type]) => buildPermissionKey(moduleId, type),
    maxLength: 15,
  })
  .map((items): RolePermission[] =>
    items.map(([moduleId, permissionType, isSystem], index) => ({
      id: index + 1,
      roleId: 1,
      moduleId,
      permissionType,
      description: '',
      companyId: null,
      isSystem,
      isActive: true,
      isDelete: false,
      roleName: null,
      moduleName: null,
      companyName: null,
    })),
  );

const scenarioArb = existingArb.chain((existing) =>
  fc
    .tuple(fc.array(fc.boolean(), { minLength: existing.length, maxLength: existing.length }), fc.array(keyArb, { maxLength: 15 }))
    .map(([keepFlags, extraKeys]) => {
      const selected = new Set<string>(extraKeys);
      existing.forEach((permission, index) => {
        if (permission.isSystem || keepFlags[index]) {
          selected.add(buildPermissionKey(permission.moduleId, permission.permissionType));
        }
      });
      return { existing, selected: selected as ReadonlySet<string> };
    }),
);

const describe_ = (moduleId: number, type: PermissionType): string => `${moduleId}-${type}`;

describe('diffPermissionGrants', () => {
  it('Feature: roles-module-refinements, Property 2: Aplicar la diferencia produce la selección', () => {
    fc.assert(
      fc.property(scenarioArb, ({ existing, selected }) => {
        const diff = diffPermissionGrants(existing, selected, describe_);
        const existingKeys = new Set(existing.map((p) => buildPermissionKey(p.moduleId, p.permissionType)));
        const createdKeys = diff.toCreate.map((r) => buildPermissionKey(r.moduleId, r.permissionType));

        expect(diff.toDelete.every((id) => !existing.find((p) => p.id === id)!.isSystem)).toBeTrue();
        expect(createdKeys.some((key) => existingKeys.has(key))).toBeFalse();
        expect(new Set(createdKeys).size).toBe(createdKeys.length);

        const remaining = existing.filter((p) => !diff.toDelete.includes(p.id));
        const resultKeys = new Set([
          ...remaining.map((p) => buildPermissionKey(p.moduleId, p.permissionType)),
          ...createdKeys,
        ]);
        expect(resultKeys).toEqual(new Set(selected));

        const applied: RolePermission[] = [
          ...remaining,
          ...diff.toCreate.map((r, index) => ({
            ...existing[0],
            id: 1000 + index,
            moduleId: r.moduleId,
            permissionType: r.permissionType,
            isSystem: false,
          })),
        ];
        const second = diffPermissionGrants(applied, selected, describe_);
        expect(second.toCreate).toEqual([]);
        expect(second.toDelete).toEqual([]);

        const unchanged = diffPermissionGrants(existing, existingKeys, describe_);
        expect(unchanged.toCreate).toEqual([]);
        expect(unchanged.toDelete).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
