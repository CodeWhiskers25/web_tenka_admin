import { PermissionType } from '../type/permission-type.type';
import { buildPermissionKey } from './build-permission-key.util';

const SINGLE_TYPES: PermissionType[] = ['C', 'R', 'U', 'D'];

export function toggleGrant(
  selected: ReadonlySet<string>,
  moduleId: number,
  type: PermissionType,
  systemKeys: ReadonlySet<string>,
): ReadonlySet<string> {
  const key = buildPermissionKey(moduleId, type);
  const next = new Set(selected);

  if (next.has(key)) {
    if (!systemKeys.has(key)) next.delete(key);
    return next;
  }

  const conflicts = type === 'CRUD' ? SINGLE_TYPES : (['CRUD'] as PermissionType[]);
  conflicts
    .map((conflict) => buildPermissionKey(moduleId, conflict))
    .filter((conflictKey) => !systemKeys.has(conflictKey))
    .forEach((conflictKey) => next.delete(conflictKey));
  next.add(key);
  return next;
}
