import { UserRoleItem } from './user-role-item.interface';

export interface UserRolesResponse {
  userId: number;
  roles: UserRoleItem[];
}
