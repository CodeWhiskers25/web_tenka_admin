import { RolePermission } from '../interfaces/role-permission.interface';

export function getCompanyLabel(
  permission: Pick<RolePermission, 'companyId' | 'companyName'>,
): string {
  if (permission.companyId == null || permission.companyName == null) {
    return 'Todas las empresas';
  }
  return permission.companyName;
}
