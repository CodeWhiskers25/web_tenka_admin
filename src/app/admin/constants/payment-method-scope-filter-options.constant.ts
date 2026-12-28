import { SelectOption } from '../../shared/interfaces/select-option.interface';

export const PAYMENT_METHOD_SCOPE_FILTER_OPTIONS: SelectOption[] = [
  { value: '', label: 'Todos los tipos' },
  { value: 'global', label: 'Global' },
  { value: 'own', label: 'Propio' },
];
