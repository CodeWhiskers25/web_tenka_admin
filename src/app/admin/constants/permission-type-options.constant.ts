import { SelectOption } from '../../shared/interfaces/select-option.interface';
import { PermissionType } from '../type/permission-type.type';

export const PERMISSION_TYPE_OPTIONS: (SelectOption & { value: PermissionType })[] = [
  { value: 'C', label: 'Crear (C)' },
  { value: 'R', label: 'Leer (R)' },
  { value: 'U', label: 'Actualizar (U)' },
  { value: 'D', label: 'Eliminar (D)' },
  { value: 'CRUD', label: 'Todos (CRUD)' },
];
