import { Observable } from 'rxjs';
import { ListPage } from './list-page.interface';

export interface CompanyScopedListOptions<TParams, TItem> {
  fetch: (companyId: number, params: TParams) => Observable<ListPage<TItem>>;
  errorMessage: string;
}
