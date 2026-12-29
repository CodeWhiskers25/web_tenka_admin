import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { finalize, map } from 'rxjs';
import { TableCustom, PageEvent } from '../../../shared/components/table-custom/table-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { MainService } from '../../../shared/services/main-service';
import { getErrorMessage } from '../../../shared/utils/http-error.utils';
import { createCompanyScopedList } from '../../../shared/utils/create-company-scoped-list.util';
import { ORDER_NUMBER_MAX_LENGTH } from '../../constants/order-search-max-length.constant';
import { ORDER_PAGE_MESSAGES } from '../../constants/order-page-messages.constant';
import { ORDER_STATUS_COLORS } from '../../constants/order-status-colors.constant';
import { ORDER_STATUS_FILTER_OPTIONS } from '../../constants/order-status-filter-options.constant';
import { ORDER_STATUS_LABELS } from '../../constants/order-status-labels.constant';
import { Order } from '../../interfaces/order.interface';
import { OrderAccess } from '../../interfaces/order-access.interface';
import { OrderListParams } from '../../interfaces/order-list-params.interface';
import { OrderService } from '../../services/order-service';
import { UserService } from '../../services/user-service';
import { buildOrderFilters } from '../../utils/build-order-filters.util';
import { formatOrderNumber } from '../../utils/format-order-number.util';
import { getOrderActions } from '../../utils/get-order-actions.util';
const RELOAD_STATUSES = [404, 409];
@Component({
  selector: 'app-order-page',
  imports: [
    DatePipe,
    DecimalPipe,
    TableCustom,
    TableCellDef,
    BadgeCustom,
    ButtonCustom,
    InputCustom,
    SelectCustom,
    ModalCustom,
  ],
  templateUrl: './order-page.html',
  styleUrl: './order-page.scss',
})
export class OrderPage {
  private orderService = inject(OrderService);
  private userService = inject(UserService);
  private mainService = inject(MainService);
  private list = createCompanyScopedList<OrderListParams, Order>({
    fetch: (companyId, { page, limit, filters }) =>
      this.orderService.getOrders(companyId, page, limit, filters).pipe(
        map(resp => ({ items: resp.orders, total: resp.total })),
      ),
    errorMessage: ORDER_PAGE_MESSAGES.loadError,
  });
  columns = [
    { key: 'orderNumber', label: 'N° orden' },
    { key: 'table', label: 'Mesa' },
    { key: 'status', label: 'Estado' },
    { key: 'total', label: 'Total' },
    { key: 'createdAt', label: 'Creada' },
  ];
  statusOptions = ORDER_STATUS_FILTER_OPTIONS;
  statusLabels = ORDER_STATUS_LABELS;
  statusColors = ORDER_STATUS_COLORS;
  messages = ORDER_PAGE_MESSAGES;
  data = this.list.items;
  total = this.list.total;
  companyId = this.list.companyId;
  loadError = this.list.error;
  isLoadingList = this.list.isLoading;
  page = signal(1);
  pageSize = signal(10);
  orderToVoid = signal<Order | null>(null);
  isVoiding = signal(false);
  statusControl = new FormControl('', { nonNullable: true });
  orderNumberControl = new FormControl('', { nonNullable: true });
  canUpdate = this.userService.hasPermission('order', 'U');
  access = computed<OrderAccess>(() => ({ canUpdate: this.canUpdate() }));
  isEmpty = computed(() => !this.isLoadingList() && !this.loadError() && this.total() === 0);
  constructor() {
    this.loadList();
  }
  actionsOf(order: Order) {
    return getOrderActions(order, this.access());
  }
  numberOf(order: Order): string {
    return formatOrderNumber(order);
  }
  loadList() {
    this.list.reload({
      page: this.page(),
      limit: this.pageSize(),
      filters: buildOrderFilters(this.statusControl.value, this.orderNumberControl.value),
    });
  }
  onPageChange(event: PageEvent) {
    this.page.set(event.page);
    this.pageSize.set(event.pageSize);
    this.loadList();
  }
  onOrderNumberChange(value: string | number) {
    const text = String(value).replace(/\D/g, '').slice(0, ORDER_NUMBER_MAX_LENGTH);
    if (this.orderNumberControl.value !== text) this.orderNumberControl.setValue(text);
    this.onFiltersChange();
  }
  onFiltersChange() {
    this.page.set(1);
    this.loadList();
  }
  requestVoid(order: Order) {
    if (!this.actionsOf(order).canVoid) return;
    this.orderToVoid.set(order);
  }
  cancelVoid() {
    this.orderToVoid.set(null);
  }
  confirmVoid() {
    const order = this.orderToVoid();
    const companyId = this.companyId();
    if (!order || !companyId) return;
    this.isVoiding.set(true);
    this.orderService
      .voidOrder(companyId, order.id)
      .pipe(finalize(() => this.isVoiding.set(false)))
      .subscribe({
        next: () => {
          this.orderToVoid.set(null);
          this.loadList();
        },
        error: (err: unknown) => {
          this.orderToVoid.set(null);
          this.handleVoidError(err);
        },
      });
  }
  private handleVoidError(err: unknown) {
    const isHttpError = err instanceof HttpErrorResponse;
    this.mainService.errorModal(isHttpError ? getErrorMessage(err, ORDER_PAGE_MESSAGES.voidError) : ORDER_PAGE_MESSAGES.voidError);
    if (isHttpError && RELOAD_STATUSES.includes(err.status)) this.loadList();
  }
}
