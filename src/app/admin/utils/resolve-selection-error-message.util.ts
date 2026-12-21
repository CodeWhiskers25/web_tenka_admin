import { extractErrorMessages } from '../../shared/utils/extract-error-messages.util';
import { SELECTION_VALIDATOR_TEXTS } from '../constants/selection-validator-texts.constant';

export function resolveSelectionErrorMessage(error: unknown): string {
  return extractErrorMessages(error)[0] ?? SELECTION_VALIDATOR_TEXTS.unknownError;
}
