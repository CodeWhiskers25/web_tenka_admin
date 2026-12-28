import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { finalize, map, Observable } from 'rxjs';
import { TableCustom, PageEvent } from '../../../shared/components/table-custom/table-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { MainService } from '../../../shared/services/main-service';
import { getErrorMessage } from '../../../shared/utils/http-error.utils';
import { createCompanyScopedList } from '../../../shared/utils/create-company-scoped-list.util';
import { CatalogClonePanel } from '../../components/catalog-clone-panel/catalog-clone-panel';
import { PaymentMethodForm } from '../../components/payment-method-form/payment-method-form';
import { PAYMENT_METHOD_NAME_MAX_LENGTH } from '../../constants/payment-method-name-max-length.constant';
import { PAYMENT_METHOD_PAGE_MESSAGES } from '../../constants/payment-method-page-messages.constant';
import { PAYMENT_METHOD_SCOPE_FILTER_OPTIONS } from '../../constants/payment-method-scope-filter-options.constant';
import { PAYMENT_METHOD_STATUS_FILTER_OPTIONS } from '../../constants/payment-method-status-filter-options.constant';
import { CreatePaymentMethodBody } from '../../interfaces/create-payment-method-body.interface';
import { PaymentMethod } from '../../interfaces/payment-method.interface';
import { PaymentMethodAccess } from '../../interfaces/payment-method-access.interface';
import { PaymentMethodListParams } from '../../interfaces/payment-method-list-params.interface';
import { UpdatePaymentMethodBody } from '../../interfaces/update-payment-method-body.interface';
import { CatalogCloneAccessService } from '../../services/catalog-clone-access-service';
import { PaymentMethodService } from '../../services/payment-method-service';
import { UserService } from '../../services/user-service';
import { buildPaymentMethodFilters } from '../../utils/build-payment-method-filters.util';
import { getPaymentMethodActions } from '../../utils/get-payment-method-actions.util';

const CONFLICT_STATUS = 409;
const RELOAD_STATUSES = [403, 404];

@Component({
  selector: 'app-payment-method-page',
  imports: [
    TableCustom,
    TableCellDef,
    BadgeCustom,
    ButtonCustom,
    InputCustom,
    SelectCustom,
    SwitchCustom,
    ModalCustom,
    PaymentMethodForm,
    CatalogClonePanel,
  ],
  templateUrl: './payment-method-page.html',
  styleUrl: './payment-method-page.scss',
})
export class PaymentMethodPage {
  private paymentMethodService = inject(PaymentMethodService);
  private userService = inject(UserService);
  private cloneAccess = inject(CatalogCloneAccessService);
  private mainService = inject(MainService);

  private list = createCompanyScopedList<PaymentMethodListParams, PaymentMethod>({
    fetch: (companyId, { page, limit, filters }) =>
      this.paymentMethodService.getPaymentMethods(companyId, page, limit, filters).pipe(
        map(resp => ({ items: resp.paymentMethods, total: resp.total })),
      ),
    errorMessage: PAYMENT_METHOD_PAGE_MESSAGES.loadError,
  });

  columns = [
    { key: 'name', label: 'Nombre', expand: true, sentenceCase: true },
    { key: 'isGlobal', label: 'Tipo' },
    { key: 'isActive', label: 'Estado' },
  ];
  statusOptions = PAYMENT_METHOD_STATUS_FILTER_OPTIONS;
  scopeOptions = PAYMENT_METHOD_SCOPE_FILTER_OPTIONS;
  messages = PAYMENT_METHOD_PAGE_MESSAGES;

  data = this.list.items;
  total = this.list.total;
  companyId = this.list.companyId;
  loadError = this.list.error;
  isLoadingList = this.list.isLoading;

  page = signal(1);
  pageSize = signal(25);
  showForm = signal(false);
  selectedMethod = signal<PaymentMethod | null>(null);
  isSaving = signal(false);
  formError = signal<string | null>(null);
  togglingIds = signal<ReadonlySet<number>>(new Set());
  pendingActive = signal<ReadonlyMap<number, boolean>>(new Map());
  methodToDelete = signal<PaymentMethod | null>(null);
  isDeleting = signal(false);

  searchControl = new FormControl('', { nonNullable: true });
  statusControl = new FormControl('', { nonNullable: true });
  scopeControl = new FormControl('', { nonNullable: true });

  canCreate = this.userService.hasPermission('payment_method', 'C');
  canUpdate = this.userService.hasPermission('payment_method', 'U');
  canDelete = this.userService.hasPermission('payment_method', 'D');
  canCloneAccess = this.cloneAccess.canClone('payment_method');
  clonePanel = viewChild(CatalogClonePanel);

  access = computed<PaymentMethodAccess>(() => ({
    canUpdate: this.canUpdate(),
    canDelete: this.canDelete(),
    canCloneAccess: this.canCloneAccess(),
  }));
  isEmpty = computed(() => !this.isLoadingList() && !this.loadError() && this.total() === 0);

  constructor() {
    effect(() => {
      if (!this.isLoadingList()) untracked(() => this.pendingActive.set(new Map()));
    });
    this.loadList();
  }

  actionsOf(method: PaymentMethod) {
    return getPaymentMethodActions(method, this.access());
  }

  displayedActive(method: PaymentMethod): boolean {
    return this.pendingActive().get(method.id) ?? method.isActive;
  }

  loadList() {
    this.list.reload({
      page: this.page(),
      limit: this.pageSize(),
      filters: buildPaymentMethodFilters(
        this.searchControl.value,
        this.statusControl.value,
        this.scopeControl.value,
      ),
    });
  }

  onPageChange(event: PageEvent) {
    this.page.set(event.page);
    this.pageSize.set(event.pageSize);
    this.loadList();
  }

  onSearchChange(value: string | number) {
    const text = String(value).slice(0, PAYMENT_METHOD_NAME_MAX_LENGTH);
    if (this.searchControl.value !== text) this.searchControl.setValue(text);
    this.onFiltersChange();
  }

  onFiltersChange() {
    this.page.set(1);
    this.loadList();
  }

  newMethod() {
    this.openForm(null);
  }

  editMethod(method: PaymentMethod) {
    this.openForm(method);
  }

  closeForm() {
    this.showForm.set(false);
    this.selectedMethod.set(null);
    this.formError.set(null);
  }

  onFormSubmitted(body: CreatePaymentMethodBody | UpdatePaymentMethodBody) {
    const companyId = this.companyId();
    if (!companyId) return;
    const selected = this.selectedMethod();
    const request$: Observable<unknown> = selected
      ? this.paymentMethodService.updatePaymentMethod(companyId, selected.id, body)
      : this.paymentMethodService.createPaymentMethod(companyId, body as CreatePaymentMethodBody);
    this.isSaving.set(true);
    this.formError.set(null);
    request$.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: () => {
        this.closeForm();
        this.loadList();
      },
      error: (err: unknown) => this.handleFormError(err),
    });
  }

  toggleActive(method: PaymentMethod, isActive: boolean) {
    const companyId = this.companyId();
    if (!companyId || this.togglingIds().has(method.id)) return;
    this.togglingIds.update(ids => new Set(ids).add(method.id));
    this.pendingActive.update(map => new Map(map).set(method.id, isActive));
    this.paymentMethodService
      .setPaymentMethodActive(companyId, method.id, isActive)
      .pipe(finalize(() => this.togglingIds.update(ids => this.withoutId(ids, method.id))))
      .subscribe({
        next: () => {
          if (method.isGlobal && !isActive) this.notifyGlobalDeactivated();
          this.loadList();
        },
        error: (err: unknown) => {
          this.pendingActive.update(map => this.withoutKey(map, method.id));
          this.handleMutationError(err, PAYMENT_METHOD_PAGE_MESSAGES.toggleError);
        },
      });
  }

  requestDelete(method: PaymentMethod) {
    if (!this.actionsOf(method).canDelete) return;
    this.methodToDelete.set(method);
  }

  cancelDelete() {
    this.methodToDelete.set(null);
  }

  confirmDelete() {
    const method = this.methodToDelete();
    const companyId = this.companyId();
    if (!method || !companyId) return;
    this.isDeleting.set(true);
    this.paymentMethodService
      .deletePaymentMethod(companyId, method.id)
      .pipe(finalize(() => this.isDeleting.set(false)))
      .subscribe({
        next: () => {
          this.methodToDelete.set(null);
          this.loadList();
        },
        error: (err: unknown) => {
          this.methodToDelete.set(null);
          this.handleMutationError(err, PAYMENT_METHOD_PAGE_MESSAGES.deleteError);
        },
      });
  }

  openClone(method: PaymentMethod) {
    this.clonePanel()?.open(method);
  }

  private openForm(method: PaymentMethod | null) {
    this.selectedMethod.set(method);
    this.formError.set(null);
    this.showForm.set(true);
  }

  private notifyGlobalDeactivated() {
    this.mainService.modalError({
      errorMsg: PAYMENT_METHOD_PAGE_MESSAGES.globalDeactivated,
      isPasswordChange: false,
      isLogOut: false,
      isOpenModal: true,
      alertType: 'WARNING',
    });
  }

  private handleFormError(err: unknown) {
    if (err instanceof HttpErrorResponse && err.status === CONFLICT_STATUS) {
      this.formError.set(getErrorMessage(err, PAYMENT_METHOD_PAGE_MESSAGES.saveError));
      return;
    }
    this.handleMutationError(err, PAYMENT_METHOD_PAGE_MESSAGES.saveError);
  }

  private handleMutationError(err: unknown, fallback: string) {
    const isHttpError = err instanceof HttpErrorResponse;
    this.mainService.errorModal(isHttpError ? getErrorMessage(err, fallback) : fallback);
    if (isHttpError && RELOAD_STATUSES.includes(err.status)) {
      this.closeForm();
      this.loadList();
    }
  }

  private withoutId(ids: ReadonlySet<number>, id: number): ReadonlySet<number> {
    const next = new Set(ids);
    next.delete(id);
    return next;
  }

  private withoutKey(map: ReadonlyMap<number, boolean>, key: number): ReadonlyMap<number, boolean> {
    const next = new Map(map);
    next.delete(key);
    return next;
  }
}
