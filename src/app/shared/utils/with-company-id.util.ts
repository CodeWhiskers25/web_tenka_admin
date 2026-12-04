import { Observable, throwError } from 'rxjs';

import { NO_ACTIVE_COMPANY_MESSAGE } from '../constants/no-active-company-message.constant';

export function withCompanyId<T>(
  companyId: number | string | null | undefined,
  request: (companyId: number) => Observable<T>,
): Observable<T> {
  const isBlankString = typeof companyId === 'string' && companyId.trim() === '';
  const numericId = companyId == null || isBlankString ? NaN : Number(companyId);
  if (!Number.isFinite(numericId)) {
    return throwError(() => new Error(NO_ACTIVE_COMPANY_MESSAGE));
  }
  return request(numericId);
}
