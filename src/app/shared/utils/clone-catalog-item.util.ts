import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CATALOG_URL_SEGMENT } from '../../admin/constants/catalog-url-segment.constant';
import { CloneCatalogBody } from '../../admin/interfaces/clone-catalog-body.interface';
import { CatalogKind } from '../../admin/type/catalog-kind.type';
import { HANDLE_ERROR_LOCALLY } from '../tokens/handle-error-locally.token';

export function cloneCatalogItem<T>(
  http: HttpClient,
  baseUrl: string,
  kind: CatalogKind,
  companyId: number,
  id: number,
  targetCompanyId: number,
): Observable<T> {
  const body: CloneCatalogBody = { targetCompanyId };
  const context = new HttpContext().set(HANDLE_ERROR_LOCALLY, true);
  return http.post<T>(`${baseUrl}/${CATALOG_URL_SEGMENT[kind]}/${companyId}/${id}/clone`, body, { context });
}
