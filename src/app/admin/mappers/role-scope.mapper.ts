import { Role } from '../interfaces/role.interface';
import { RoleScope } from '../interfaces/role-scope.interface';

export function toRoleScope(role: Pick<Role, 'companyId' | 'isSystem'>): RoleScope {
  if (role.companyId === null) return { label: 'Global', color: 'var(--color-info)' };
  if (role.isSystem) return { label: 'Sistema', color: 'var(--color-warning)' };
  return { label: 'Compañía', color: 'var(--color-success)' };
}
