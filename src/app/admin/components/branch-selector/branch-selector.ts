import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { SpinnerCustom } from '../../../shared/components/spinner-custom/spinner-custom';
import { MainService } from '../../../shared/services/main-service';
import { classifyCloneError } from '../../../shared/utils/classify-clone-error.util';
import { Branch } from '../../interfaces/branch.interface';
import { CloneResult } from '../../interfaces/clone-result.interface';
import { CatalogCloneService } from '../../services/catalog-clone-service';
import { CompanyService } from '../../services/company-service';
import { CatalogKind } from '../../type/catalog-kind.type';
import { canConfirmClone } from '../../utils/can-confirm-clone.util';
import { getCloneScopeText } from '../../utils/get-clone-scope-text.util';

const BRANCHES_LIMIT = 100;
const NO_BRANCHES_MESSAGE = 'No hay sucursales disponibles.';
const BRANCHES_ERROR_MESSAGE = 'No se pudieron cargar las sucursales.';

@Component({
  selector: 'app-branch-selector',
  imports: [ModalCustom, AlertCustom, SpinnerCustom],
  templateUrl: './branch-selector.html',
  styleUrl: './branch-selector.scss'
})
export class BranchSelector implements OnInit {
  private companyService = inject(CompanyService);
  private cloneService = inject(CatalogCloneService);
  private mainService = inject(MainService);
  private destroyRef = inject(DestroyRef);

  kind = input.required<CatalogKind>();
  source = input.required<{ id: number; name: string }>();
  companyId = input.required<number>();
  extraNotice = input<string | null>(null);

  cloned = output<CloneResult>();
  closed = output<void>();
  staleItem = output<void>();

  branches = signal<Branch[]>([]);
  isLoadingBranches = signal(true);
  branchesFailed = signal(false);
  selectedBranchId = signal<number | null>(null);
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);

  noBranchesMessage = NO_BRANCHES_MESSAGE;
  branchesErrorMessage = BRANCHES_ERROR_MESSAGE;

  scopeText = computed(() => getCloneScopeText(this.kind()));
  hasNoBranches = computed(
    () => !this.isLoadingBranches() && !this.branchesFailed() && this.branches().length === 0
  );
  canConfirm = computed(() =>
    canConfirmClone({
      kind: this.kind(),
      isLoadingBranches: this.isLoadingBranches(),
      branchesFailed: this.branchesFailed(),
      selectedBranchId: this.selectedBranchId(),
      isSubmitting: this.isSubmitting(),
    })
  );

  ngOnInit(): void {
    this.companyService
      .getBranches(this.companyId(), 1, BRANCHES_LIMIT)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resp) => {
          this.branches.set(resp.branches ?? []);
          this.isLoadingBranches.set(false);
        },
        error: () => {
          this.branchesFailed.set(true);
          this.isLoadingBranches.set(false);
        },
      });
  }

  select(branchId: number | undefined): void {
    if (branchId === undefined || this.isSubmitting()) return;
    this.selectedBranchId.set(branchId);
  }

  confirm(): void {
    const targetId = this.selectedBranchId();
    if (!this.canConfirm() || targetId === null) return;
    const targetBranch = this.branches().find((branch) => branch.id === targetId);
    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.cloneService
      .clone(this.kind(), this.companyId(), this.source().id, targetId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (copy) => {
          this.isSubmitting.set(false);
          this.cloned.emit({
            kind: this.kind(),
            sourceId: this.source().id,
            targetCompanyId: targetId,
            targetBranchName: targetBranch?.name ?? '',
            copy,
          });
        },
        error: (err: HttpErrorResponse) => this.handleCloneError(err),
      });
  }

  close(): void {
    this.closed.emit();
  }

  private handleCloneError(err: HttpErrorResponse): void {
    this.isSubmitting.set(false);
    const outcome = classifyCloneError(err);
    if (outcome.action === 'close-and-reload') {
      this.staleItem.emit();
      this.closed.emit();
      return;
    }
    if (outcome.action === 'permission-denied') {
      this.closed.emit();
      this.mainService.errorModal(outcome.message);
      return;
    }
    this.errorMessage.set(outcome.message);
  }
}
