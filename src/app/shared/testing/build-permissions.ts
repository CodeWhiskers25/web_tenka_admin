import { Permission } from '../../admin/interfaces/permission.interface';

export const buildPermissions = (grants: Record<string, string[]>): Permission[] =>
  Object.entries(grants).map(([module, type]) => ({ module, type }));
