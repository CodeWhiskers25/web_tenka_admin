import { SelectOption } from '../../shared/interfaces/select-option.interface';

export const PAYMENT_METHOD_STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'true', label: 'Activo' },
  { value: 'false', label: 'Inactivo' },
];
