import { RolePermissionRequest } from './role-permission-request.interface';

export interface PermissionChangeSet {
  toCreate: RolePermissionRequest[];
  toDelete: number[];
}
