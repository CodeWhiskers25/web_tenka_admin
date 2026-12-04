import { PermissionType } from '../type/permission-type.type';

export const PERMISSION_ACTION_LABELS: Record<PermissionType, string> = {
  C: 'crear',
  R: 'consultar',
  U: 'actualizar',
  D: 'eliminar',
  CRUD: 'crear, consultar, actualizar y eliminar',
};
