import { PermissionType } from '../type/permission-type.type';

export function buildPermissionKey(moduleId: number, type: PermissionType): string {
  return `${moduleId}:${type}`;
}
