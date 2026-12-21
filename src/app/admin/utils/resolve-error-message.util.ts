import { extractErrorMessages } from '../../shared/utils/extract-error-messages.util';
import { getHttpStatus } from './get-http-status.util';
export function resolveErrorMessage(
  error: unknown,
  fallback: string,
  statusMessages: Partial<Record<number, string>> = {},
): string {
  const status = getHttpStatus(error);
  const mapped = status === null ? undefined : statusMessages[status];
  return mapped ?? (extractErrorMessages(error).join(' ') || fallback);
}
