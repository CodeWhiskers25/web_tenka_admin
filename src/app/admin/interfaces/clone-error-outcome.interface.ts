import { CloneErrorAction } from '../type/clone-error-action.type';

export interface CloneErrorOutcome {
  action: CloneErrorAction;
  message: string;
}
