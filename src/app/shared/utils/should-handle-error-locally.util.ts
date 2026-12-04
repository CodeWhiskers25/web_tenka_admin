import ErrorResponseEnum from '../modules/enums/error-response-enum';

const SESSION_STATUSES: unknown[] = [ErrorResponseEnum.PasswordChangeRequired, ErrorResponseEnum.UserLogged];

export function shouldHandleErrorLocally(status: unknown): boolean {
  return !SESSION_STATUSES.includes(status);
}
