export interface BranchSelectorState {
  kind: string;
  isLoadingBranches: boolean;
  branchesFailed: boolean;
  selectedBranchId: number | null;
  isSubmitting: boolean;
}
