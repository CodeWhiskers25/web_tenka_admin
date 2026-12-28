import { CloneResult } from '../interfaces/clone-result.interface';
import { CloneResultDescription } from '../interfaces/clone-result-description.interface';
import {
  MENU_ACTIVATION_NOTE,
  PAYMENT_METHOD_CLONE_NOTE,
  REUSE_BY_NAME_OR_CODE_NOTE,
} from '../constants/clone-result-notes.constant';

export function describeCloneResult(
  result: CloneResult,
  canUpdate: boolean,
): CloneResultDescription {
  const { copy, kind, targetBranchName } = result;
  const message = copy.isActive
    ? `Se creó la copia "${copy.name}" en la sucursal "${targetBranchName}".`
    : `Se creó la copia "${copy.name}" en la sucursal "${targetBranchName}". La copia está inactiva.`;

  const notes: string[] = [];
  if (kind === 'menu' && !copy.isActive) {
    notes.push(MENU_ACTIVATION_NOTE);
  }
  if (kind === 'category' || kind === 'product') {
    notes.push(REUSE_BY_NAME_OR_CODE_NOTE);
  }

  if (kind === 'payment_method') {
    notes.push(PAYMENT_METHOD_CLONE_NOTE);
  }
  return { message, notes, showActivate: !copy.isActive && canUpdate };
}
