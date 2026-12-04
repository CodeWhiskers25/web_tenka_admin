import { Component, effect, inject, signal, ViewChild } from '@angular/core';
import { TableCustom, PageEvent } from '../../../shared/components/table-custom/table-custom';
import { CompanyService } from '../../services/company-service';
import { UserService } from '../../services/user-service';
import { Branch } from '../../interfaces/branch.interface';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { FormBranch } from './components/form-branch/form-branch';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { finalize, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-branches-page',
  imports: [ButtonCustom, TableCustom, FormBranch, InputCustom, ModalCustom],
  templateUrl: './branches-page.html',
  styleUrl: './branches-page.scss'
})
export class BranchesPage {

  private companyService = inject(CompanyService);
  private userService    = inject(UserService);

  columns = [
    { key: 'id',          label: '#' },
    { key: 'name',        label: 'Nombre' },
    { key: 'address',     label: 'Dirección' },
    { key: 'phone',       label: 'Teléfono' },
    { key: 'description', label: 'Descripción' },
  ];

  data     = signal<Branch[]>([]);
  total    = signal(0);
  page     = signal(1);
  pageSize = signal(10);
  search   = signal('');

  private search$ = new Subject<string>();

  @ViewChild(FormBranch) formBranchRef!: FormBranch;

  showModal      = signal(false);
  isLoading      = signal(false);
  selectedBranch = signal<Branch | null>(null);
  modalStep      = signal<1 | 2>(1);

  canCreate = this.userService.hasPermission('company', 'C');
  canUpdate = this.userService.hasPermission('company', 'U');
  canDelete = this.userService.hasPermission('company', 'D');

  branchToDelete = signal<Branch | null>(null);
  isDeleting     = signal(false);

  private lastLoadedCompanyId: number | null = null;

  constructor() {
    effect(() => {
      const companyId = this.companyService.activeCompany()?.id;
      if (companyId == null || companyId === this.lastLoadedCompanyId) return;

      this.lastLoadedCompanyId = companyId;
      this.page.set(1);
      this.loadBranches(1, this.pageSize());
    });

    this.search$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(term => {
      this.search.set(term);
      this.page.set(1);
      this.loadBranches(1, this.pageSize(), term);
    });
  }

  loadBranches(page: number, limit: number, search: string = this.search()) {
    const companyId = this.companyService.activeCompany()?.id;
    if (!companyId) return;

    this.companyService.getBranches(companyId, page, limit, search).subscribe(resp => {
      this.data.set(resp.branches);
      this.total.set(resp.total);
    });
  }

  onSearch(value: string | number) {
    this.search$.next(String(value));
  }

  onPageChange(event: PageEvent) {
    this.loadBranches(event.page, event.pageSize, this.search());
  }

  newBranch() {
    this.selectedBranch.set(null);
    this.modalStep.set(1);
    this.showModal.set(true);
  }

  editBranch(branch: Branch) {
    this.selectedBranch.set(branch);
    this.modalStep.set(1);
    this.showModal.set(true);
  }

  onCancel() {
    this.showModal.set(false);
    this.selectedBranch.set(null);
    this.modalStep.set(1);
  }

  onSavedCreate(body: Branch) {
    const companyId = this.companyService.activeCompany()?.id;
    if (!companyId) return;

    this.isLoading.set(true);
    this.companyService.createBranch({ ...body, parentId: companyId }).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (created) => {
        this.modalStep.set(2);
        this.formBranchRef.goToStep2(created);
        this.loadBranches(this.page(), this.pageSize());
      },
      error: (err) => console.error('Error al crear sucursal:', err),
    });
  }

  onSavedUpdate(body: Branch) {
    const selected = this.selectedBranch();
    if (!selected) return;

    this.isLoading.set(true);
    this.companyService.updateBranch(selected.id!, body).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: () => {
        this.showModal.set(false);
        this.selectedBranch.set(null);
        this.loadBranches(this.page(), this.pageSize());
      },
      error: (err) => console.error('Error al actualizar sucursal:', err),
    });
  }

  deleteBranch(branch: Branch) {
    this.branchToDelete.set(branch);
  }

  onDeleteConfirmed() {
    const branch = this.branchToDelete();
    if (!branch?.id) return;

    this.isDeleting.set(true);
    this.companyService.deleteBranch(branch.id).pipe(
      finalize(() => this.isDeleting.set(false))
    ).subscribe({
      next: () => {
        this.branchToDelete.set(null);
        this.loadBranches(this.page(), this.pageSize());
      },
      error: (err) => console.error('Error al eliminar sucursal:', err),
    });
  }

  onDeleteCancelled() {
    this.branchToDelete.set(null);
  }
}
