import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

import { ImageCheckResult } from '../types';

export function toImageCheckResult(err: unknown): ImageCheckResult {
  return err instanceof HttpErrorResponse && err.status === HttpStatusCode.NotFound ? false : null;
}
