import { Signal } from '@angular/core';

export interface CompanyScopedList<TParams, TItem> {
  items: Signal<TItem[]>;
  total: Signal<number>;
  error: Signal<string | null>;
  isLoading: Signal<boolean>;
  companyId: Signal<number | null>;
  reload: (params: TParams) => void;
}
