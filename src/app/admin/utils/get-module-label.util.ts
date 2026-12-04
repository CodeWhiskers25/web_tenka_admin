import { RolePermission } from '../interfaces/role-permission.interface';

export function getModuleLabel(
  permission: Pick<RolePermission, 'moduleId' | 'moduleName'>,
): string | number {
  const name = permission.moduleName?.trim();
  return name ? name : permission.moduleId;
}
