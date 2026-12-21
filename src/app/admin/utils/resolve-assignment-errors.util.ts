import { HttpErrorResponse } from '@angular/common/http';
import { extractErrorMessages } from '../../shared/utils/extract-error-messages.util';
import { PRODUCT_MODIFIER_TEXTS } from '../constants/product-modifier-texts.constant';

const CONFLICT_STATUS = 409;
const SERVER_ERROR_STATUS = 500;

export function resolveAssignmentErrors(error: unknown): string[] {
  if (error instanceof HttpErrorResponse) {
    if (error.status === CONFLICT_STATUS) {
      return [PRODUCT_MODIFIER_TEXTS.alreadyAssigned];
    }
    if (error.status === SERVER_ERROR_STATUS) {
      return [PRODUCT_MODIFIER_TEXTS.serverError];
    }
  }
  const messages = extractErrorMessages(error);
  return messages.length > 0 ? messages : [PRODUCT_MODIFIER_TEXTS.unknownError];
}
