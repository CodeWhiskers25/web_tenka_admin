import { HttpContext } from '@angular/common/http';

import { COMPANY_CONTEXT } from '../tokens/company-context.token';

export function companyContextOptions(): { context: HttpContext } {
  return { context: new HttpContext().set(COMPANY_CONTEXT, true) };
}
