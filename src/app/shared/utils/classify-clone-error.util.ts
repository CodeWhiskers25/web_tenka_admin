import { HttpErrorResponse } from '@angular/common/http';

import { CloneErrorOutcome } from '../../admin/interfaces/clone-error-outcome.interface';
import ErrorResponseEnum from '../modules/enums/error-response-enum';

const NOT_A_BRANCH_MESSAGE = 'La empresa destino debe ser una sucursal de la empresa propietaria';
const STALE_ITEM_MESSAGES = [
  'La categoría no se encuentra registrado',
  'El producto no se encuentra registrado',
  'El mnu no se encuentra registrado',
];
const PAYMENT_METHOD_NOT_FOUND_MESSAGE = 'El método de pago no se encuentra registrado';
const STALE_ITEM_OUTCOME_MESSAGE = 'El elemento ya no existe.';
const PERMISSION_DENIED_MESSAGE = 'No tienes permiso para realizar esta operación.';
const GENERIC_MESSAGE = 'No se pudo enviar el elemento a la sucursal. Intenta de nuevo.';

interface ApiErrorBody {
  msg?: unknown;
  status?: unknown;
}

function readBody(err: HttpErrorResponse): ApiErrorBody | null {
  const raw = err.error;
  const parsed = Array.isArray(raw) ? raw[0] : raw;
  return parsed && typeof parsed === 'object' ? (parsed as ApiErrorBody) : null;
}

function readMessage(body: ApiErrorBody | null): string | null {
  return typeof body?.msg === 'string' ? body.msg : null;
}

export function classifyCloneError(err: HttpErrorResponse): CloneErrorOutcome {
  const body = readBody(err);
  const message = readMessage(body);

  if (err.status === 409 && message === NOT_A_BRANCH_MESSAGE) {
    return { action: 'stay', message };
  }
  if (err.status === 409 && message !== null && STALE_ITEM_MESSAGES.includes(message)) {
    return { action: 'close-and-reload', message: STALE_ITEM_OUTCOME_MESSAGE };
  }
  if (err.status === 404 && message === PAYMENT_METHOD_NOT_FOUND_MESSAGE) {
    return { action: 'close-and-reload', message: STALE_ITEM_OUTCOME_MESSAGE };
  }
  if (err.status === 400 && body?.status === ErrorResponseEnum.PermissionDenied) {
    return { action: 'permission-denied', message: PERMISSION_DENIED_MESSAGE };
  }
  if (err.status === 400 && Array.isArray(err.error) && err.error.length > 0 && message !== null) {
    return { action: 'stay', message };
  }
  return { action: 'stay', message: GENERIC_MESSAGE };
}
