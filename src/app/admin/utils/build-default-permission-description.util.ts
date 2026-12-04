import { PERMISSION_ACTION_LABELS } from '../constants/permission-action-labels.constant';
import { PermissionType } from '../type/permission-type.type';

const MAX_DESCRIPTION_LENGTH = 255;

export const buildDefaultPermissionDescription = (moduleName: string, type: PermissionType): string =>
  `Permite ${PERMISSION_ACTION_LABELS[type]} en el módulo ${moduleName}`.slice(0, MAX_DESCRIPTION_LENGTH);
