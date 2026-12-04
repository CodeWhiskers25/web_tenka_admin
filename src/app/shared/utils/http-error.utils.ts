import { HttpErrorResponse } from '@angular/common/http';

const SERVICE_UNAVAILABLE_STATUS = 503;
const SERVICE_UNAVAILABLE_MESSAGE = 'El servicio no está disponible en este momento. Inténtalo de nuevo más tarde.';

export function getErrorMessage(err: HttpErrorResponse, fallback: string): string {
  if (err.status === SERVICE_UNAVAILABLE_STATUS) {
    return SERVICE_UNAVAILABLE_MESSAGE;
  }
  const raw = err.error;
  const parsed = Array.isArray(raw) ? raw[0] : raw;
  const msg = typeof parsed?.msg === 'string' ? parsed.msg.trim() : '';
  return msg || fallback;
}
