import { PermissionType } from '../type/permission-type.type';

export interface RolePermission {
  id: number;
  roleId: number;
  moduleId: number;
  permissionType: PermissionType;
  description: string;
  companyId: number | null;
  isSystem: boolean;
  isActive: boolean;
  isDelete: boolean;
  roleName: string | null;
  moduleName: string | null;
  companyName: string | null;
}
