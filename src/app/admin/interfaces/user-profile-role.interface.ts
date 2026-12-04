import { PermissionItem } from './permission-item.interface';

export interface UserProfileRole {
  id?: number;
  name?: string;
  level: number;
  permissions: PermissionItem[];
}
