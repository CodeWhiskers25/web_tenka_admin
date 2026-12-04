import { PermissionType } from '../type/permission-type.type';
import { CLONE_MODULE_NAMES } from '../constants/clone-module-names.constant';
import { PERMISSION_TYPE_OPTIONS } from '../constants/permission-type-options.constant';

export function getAllowedPermissionTypes(moduleName: string): PermissionType[] {
  if (CLONE_MODULE_NAMES.includes(moduleName)) {
    return ['C'];
  }
  return PERMISSION_TYPE_OPTIONS.map((option) => option.value);
}
