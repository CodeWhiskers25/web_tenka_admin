import { ORDER_VOID_RESOLVER_MAX_LEVEL, ORDER_VOID_RESOLVER_ROLE_NAMES } from '../constants/order-void-resolver-role-names.constant';
import { UserProfileRole } from '../interfaces/user-profile-role.interface';
export const isOrderVoidResolver = (roles: UserProfileRole[], level: number | null): boolean =>
  (level !== null && level <= ORDER_VOID_RESOLVER_MAX_LEVEL) ||
  roles.some((role) => role.name !== undefined && ORDER_VOID_RESOLVER_ROLE_NAMES.includes(role.name));
