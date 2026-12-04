import { HttpParams } from '@angular/common/http';

export function buildPagedParams(page: number, limit: number, search?: string): HttpParams {
  let params = new HttpParams()
    .set('page', page)
    .set('limit', limit);
  if (search && search.trim()) {
    params = params.set('search', search.trim());
  }
  return params;
}
