import { HttpErrorResponse } from '@angular/common/http';
export function getHttpStatus(error: unknown): number | null {
  return error instanceof HttpErrorResponse ? error.status : null;
}
