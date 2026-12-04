import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';

import { CompanyService } from '../../admin/services/company-service';
import { NO_ACTIVE_COMPANY_MESSAGE } from '../constants/no-active-company-message.constant';
import { COMPANY_CONTEXT } from '../tokens/company-context.token';

export const companyContextInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.context.get(COMPANY_CONTEXT)) return next(req);

  const companyId = inject(CompanyService).activeCompany()?.id;
  if (companyId == null) return throwError(() => new Error(NO_ACTIVE_COMPANY_MESSAGE));

  return next(req.clone({ params: req.params.set('companyId', companyId) }));
};
