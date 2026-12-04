import { PermissionType } from '../type/permission-type.type';

export interface RolePermissionRequest {
  moduleId: number;
  permissionType: PermissionType;
  description: string;
}
