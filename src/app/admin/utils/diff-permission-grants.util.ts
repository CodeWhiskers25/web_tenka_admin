import { PermissionChangeSet } from '../interfaces/permission-change-set.interface';
import { RolePermission } from '../interfaces/role-permission.interface';
import { PermissionType } from '../type/permission-type.type';
import { buildPermissionKey } from './build-permission-key.util';

export function diffPermissionGrants(
  existing: RolePermission[],
  selected: ReadonlySet<string>,
  describe: (moduleId: number, type: PermissionType) => string,
): PermissionChangeSet {
  const existingKeys = new Set(existing.map((p) => buildPermissionKey(p.moduleId, p.permissionType)));

  const toCreate = [...selected]
    .filter((key) => !existingKeys.has(key))
    .map((key) => {
      const [moduleId, permissionType] = key.split(':');
      return {
        moduleId: Number(moduleId),
        permissionType: permissionType as PermissionType,
        description: describe(Number(moduleId), permissionType as PermissionType),
      };
    });

  const toDelete = existing
    .filter((p) => !p.isSystem && !selected.has(buildPermissionKey(p.moduleId, p.permissionType)))
    .map((p) => p.id);

  return { toCreate, toDelete };
}
