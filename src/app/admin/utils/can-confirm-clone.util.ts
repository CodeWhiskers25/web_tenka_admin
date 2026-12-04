import { BranchSelectorState } from '../interfaces/branch-selector-state.interface';
import { getCloneScopeText } from './get-clone-scope-text.util';

export function canConfirmClone(state: BranchSelectorState): boolean {
  return (
    state.selectedBranchId !== null &&
    !state.isLoadingBranches &&
    !state.branchesFailed &&
    !state.isSubmitting &&
    getCloneScopeText(state.kind) !== null
  );
}
