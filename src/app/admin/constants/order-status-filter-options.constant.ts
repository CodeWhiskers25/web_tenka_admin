import { SelectOption } from '../../shared/interfaces/select-option.interface';
export const ORDER_STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'OPEN', label: 'Abierta' },
  { value: 'VOID_PENDING', label: 'Pendiente de aprobación' },
  { value: 'CLOSED', label: 'Cerrada' },
  { value: 'VOIDED', label: 'Anulada' },
];
