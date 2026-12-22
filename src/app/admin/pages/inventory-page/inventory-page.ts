import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, finalize, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TableCustom, PageEvent } from '../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';

import { InventoryService } from '../../services/inventory-service';
import { UserService } from '../../services/user-service';
import { ProductService } from '../../services/product-service';

import {
  InventoryItem,
} from '../../interfaces/inventory-item.interface';
import { SelectOption, SelectPaginatedCustom } from '../../../shared/components/select-paginated-custom/select-paginated-custom';
import { InventoryMovementType } from '../../type/inventory-movement.type';
import { InventoryReasonType } from '../../type/inventory-reason.type';
import { InventoryHistoryItem } from '../../interfaces/inventory-history-item.interface';
import { toSentenceCase } from '../../../shared/utils/to-sentence-case.util';
import { SentenceCasePipe } from '../../../shared/pipes/sentence-case.pipe';

type ActiveTab = 'inventory' | 'alerts' | 'movements';

@Component({
  selector: 'app-inventory-page',
  imports: [SentenceCasePipe, 
    TableCustom,
    BadgeCustom,
    TableCellDef,
    ButtonCustom,
    InputCustom,
    ReactiveFormsModule,
    SelectPaginatedCustom,
    SelectCustom,
    SwitchCustom,
  ],
  templateUrl: './inventory-page.html',
  styleUrl: './inventory-page.scss',
})
export class InventoryPage implements OnInit {
  private inventoryService = inject(InventoryService);
  private userService = inject(UserService);
  private productService = inject(ProductService);
  private fb = inject(FormBuilder);

  canCreate = this.userService.hasPermission('inventory', 'C');
  canUpdate = this.userService.hasPermission('inventory', 'U');
  canDelete = this.userService.hasPermission('inventory', 'D');

  activeTab = signal<ActiveTab>('inventory');

  inventoryColumns = [
    { key: 'code', label: 'Código' },
    { key: 'name', label: 'Producto', expand: true, sentenceCase: true },
    { key: 'unitMeasure', label: 'Unidad' },
    { key: 'stock', label: 'Stock' },
    { key: 'minStock', label: 'Stock mín.' },
    { key: 'isActive', label: 'Activo' },
  ];

  movementColumns = [
    { key: 'createdAt', label: 'Fecha' },
    { key: 'productCode', label: 'Código' },
    { key: 'productName', label: 'Producto', expand: true, sentenceCase: true },
    { key: 'unitMeasure', label: 'Unidad' },
    { key: 'type', label: 'Tipo' },
    { key: 'reasonType', label: 'Razón' },
    { key: 'quantity', label: 'Cantidad' },
    { key: 'reason', label: 'Descripción', expand: true },
    { key: 'userName', label: 'Usuario' },
  ];

  readonly UNITS: string[] = ['kg', 'g', 'l', 'ml', 'unidad'];
  readonly MOVEMENT_TYPES: InventoryMovementType[] = ['IN', 'OUT', 'LOSS', 'TRANSFER'];
  readonly REASON_TYPES: InventoryReasonType[] = [
    'PURCHASE', 'SALE', 'RETURN', 'ADJUSTMENT', 'DAMAGE', 'EXPIRED', 'TRANSFER',
  ];

  inventoryData = signal<any[]>([]);
  inventoryTotal = signal(0);
  inventoryPage = signal(1);
  inventoryPageSize = signal(10);
  filterUnit = signal('');
  filterActive = signal<boolean | undefined>(undefined);

  alertsData = signal<any[]>([]);
  alertsTotal = signal(0);
  alertsPage = signal(1);
  alertsPageSize = signal(10);

  movementsData = signal<any[]>([]);
  movementsTotal = signal(0);
  movementsPage = signal(1);
  movementsPageSize = signal(10);
  filterMovType = signal<InventoryMovementType | ''>('');
  filterReasonType = signal<InventoryReasonType | ''>('');
  movDateFrom = signal('');
  movDateTo = signal('');

  readonly today = new Date().toISOString().split('T')[0];

  private invSearch$ = new Subject<string>();
  private movSearch$ = new Subject<string>();
  invSearchTerm = signal('');
  movSearchTerm = signal('');

  showCreateModal = signal(false);
  showMovementModal = signal(false);
  showEditModal = signal(false);
  showDeleteModal = signal(false);

  isLoading = signal(false);
  selectedItem = signal<InventoryItem | null>(null);

  productOptions = signal<SelectOption[]>([]);
  productsPage = signal(1);
  productsHasMore = signal(false);
  productsLoading = signal(false);

  createForm = this.fb.group({
    productId: ['', Validators.required],
    stock: ['', [Validators.required, Validators.min(0)]],
    minStock: ['', [Validators.required, Validators.min(0)]],
  });

  movementForm = this.fb.group({
    type: ['IN' as InventoryMovementType, Validators.required],
    quantity: ['', [Validators.required, Validators.min(0.001)]],
    reason: ['', Validators.required],
    reasonType: ['PURCHASE' as InventoryReasonType, Validators.required],
  });

  editForm = this.fb.group({
    minStock: ['', [Validators.required, Validators.min(0)]],
    isActive: [true],
  });

  unitFilterControl = new FormControl<string>('', { nonNullable: true });
  movTypeFilterControl = new FormControl<string>('', { nonNullable: true });
  reasonTypeFilterControl = new FormControl<string>('', { nonNullable: true });

  get unitOptions(): SelectOption[] {
    return [
      { value: '', label: 'Todas las unidades' },
      ...this.UNITS.map(unit => ({ value: unit, label: unit })),
    ];
  }

  get movTypeFilterOptions(): SelectOption[] {
    return [
      { value: '', label: 'Todos los tipos' },
      ...this.MOVEMENT_TYPES.map(t => ({ value: t, label: this.movTypeLabel(t) })),
    ];
  }

  get reasonTypeFilterOptions(): SelectOption[] {
    return [
      { value: '', label: 'Todas las razones' },
      ...this.REASON_TYPES.map(r => ({ value: r, label: this.reasonTypeLabel(r) })),
    ];
  }

  get movTypeOptions(): SelectOption[] {
    return this.MOVEMENT_TYPES.map(t => ({ value: t, label: this.movTypeLabel(t) }));
  }

  get reasonTypeOptions(): SelectOption[] {
    return this.REASON_TYPES.map(r => ({ value: r, label: this.reasonTypeLabel(r) }));
  }

  constructor() {
    this.invSearch$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(term => {
      this.invSearchTerm.set(term);
      this.inventoryPage.set(1);
      this.loadInventory(1, this.inventoryPageSize());
    });

    this.movSearch$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(term => {
      this.movSearchTerm.set(term);
      this.movementsPage.set(1);
      this.loadMovements(1, this.movementsPageSize());
    });
  }

  ngOnInit(): void {
    this.loadInventory(1, this.inventoryPageSize());
    this.loadProducts(1);
  }

  private get companyId(): number | undefined {
    return this.userService.profile()?.companyId;
  }

  loadInventory(page: number, limit: number) {
    const cid = this.companyId;
    if (!cid) return;
    this.inventoryService
      .getInventory(cid, page, limit, this.invSearchTerm(), this.filterUnit(), this.filterActive())
      .subscribe(resp => {
        this.inventoryData.set(this.mapInventoryRows(resp.products));
        this.inventoryTotal.set(resp.total);
      });
  }

  loadAlerts(page: number, limit: number) {
    const cid = this.companyId;
    if (!cid) return;
    this.inventoryService.getAlerts(cid, page, limit).subscribe(resp => {
      this.alertsData.set(this.mapInventoryRows(resp.products));
      this.alertsTotal.set(resp.total);
    });
  }

  loadMovements(page: number, limit: number) {
    const cid = this.companyId;
    if (!cid) return;
    this.inventoryService
      .getInventoryHistory(cid, {
        page,
        limit,
        search: this.movSearchTerm(),
        type: this.filterMovType(),
        reasonType: this.filterReasonType(),
        dateFrom: this.movDateFrom() || undefined,
        dateTo: this.movDateTo() || undefined,
      })
      .subscribe(resp => {
        this.movementsData.set(this.mapMovementRows(resp.inventoryHistory));
        this.movementsTotal.set(resp.total);
      });
  }

  loadProducts(page: number) {
    const cid = this.companyId;
    if (!cid) return;
    this.productsLoading.set(true);
    this.productService.getProducts(cid, page, 10).pipe(
      finalize(() => this.productsLoading.set(false))
    ).subscribe(resp => {
      const opts = resp.products
        .filter(p => p.isActive)
        .map(p => ({ value: p.id, label: `${p.code} — ${toSentenceCase(p.name)}` }));
      this.productOptions.update(prev => page === 1 ? opts : [...prev, ...opts]);
      this.productsHasMore.set(resp.hasNextPage);
      this.productsPage.set(page);
    });
  }

  private mapInventoryRows(items: InventoryItem[]) {
    return items.map(item => ({
      _raw: item,
      id: item.id,
      code: item.product.code,
      name: item.product.name,
      unitMeasure: item.product.unitMeasure,
      stock: item.stock,
      minStock: item.minStock,
      isActive: item.isActive,
    }));
  }

  private mapMovementRows(items: InventoryHistoryItem[]) {
    return items.map(item => ({
      _id: item._id,
      createdAt: new Date(item.createdAt).toLocaleString('es-PE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }),
      productCode: item.product?.code ?? '—',
      productName: item.product?.name ?? '—',
      unitMeasure: item.product?.unitMeasure ?? '—',
      type: item.type,
      reasonType: item.reasonType,
      quantity: item.quantity,
      reason: item.reason,
      userName: item.user
        ? `${item.user.firstName} ${item.user.lastName}`.trim() || item.user.userName
        : '—',
    }));
  }

  setTab(tab: ActiveTab) {
    this.activeTab.set(tab);
    if (tab === 'alerts' && this.alertsTotal() === 0) {
      this.loadAlerts(1, this.alertsPageSize());
    }
    if (tab === 'movements' && this.movementsTotal() === 0) {
      this.loadMovements(1, this.movementsPageSize());
    }
  }

  toString(value: string | number): string { return String(value); }

  onInvSearch(value: string | number) { this.invSearch$.next(String(value)); }

  onFilterUnit(unit: string) {
    this.filterUnit.set(unit);
    this.inventoryPage.set(1);
    this.loadInventory(1, this.inventoryPageSize());
  }

  onFilterActive(value: boolean | undefined) {
    this.filterActive.set(value);
    this.inventoryPage.set(1);
    this.loadInventory(1, this.inventoryPageSize());
  }

  onInvPageChange(event: PageEvent) {
    this.inventoryPage.set(event.page);
    this.inventoryPageSize.set(event.pageSize);
    this.loadInventory(event.page, event.pageSize);
  }

  onAlertsPageChange(event: PageEvent) {
    this.alertsPage.set(event.page);
    this.alertsPageSize.set(event.pageSize);
    this.loadAlerts(event.page, event.pageSize);
  }

  onMovSearch(value: string | number) { this.movSearch$.next(String(value)); }

  onFilterMovType(type: string) {
    this.filterMovType.set(type as InventoryMovementType | '');
    this.movementsPage.set(1);
    this.loadMovements(1, this.movementsPageSize());
  }

  onFilterReasonType(reasonType: string) {
    this.filterReasonType.set(reasonType as InventoryReasonType | '');
    this.movementsPage.set(1);
    this.loadMovements(1, this.movementsPageSize());
  }

  onMovDateFrom(value: string) {
    this.movDateFrom.set(value ? `${value}T00:00:00` : '');
    this.movementsPage.set(1);
    this.loadMovements(1, this.movementsPageSize());
  }

  onMovDateTo(value: string) {
    this.movDateTo.set(value ? `${value}T23:59:59` : '');
    this.movementsPage.set(1);
    this.loadMovements(1, this.movementsPageSize());
  }

  onMovPageChange(event: PageEvent) {
    this.movementsPage.set(event.page);
    this.movementsPageSize.set(event.pageSize);
    this.loadMovements(event.page, event.pageSize);
  }

  openCreateModal() {
    this.createForm.reset({ stock: '', minStock: '', productId: '' });
    this.showCreateModal.set(true);
  }

  onCreateSubmit() {
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid) return;
    const cid = this.companyId;
    if (!cid) return;

    const v = this.createForm.value;
    this.isLoading.set(true);
    this.inventoryService.createInventory(cid, {
      productId: Number(v.productId),
      stock: Number(v.stock),
      minStock: Number(v.minStock),
    }).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.showCreateModal.set(false);
          this.loadInventory(this.inventoryPage(), this.inventoryPageSize());
        },
      });
  }

  openMovementModal(item: any) {
    this.selectedItem.set(item._raw as InventoryItem);
    this.movementForm.reset({ type: 'IN', reasonType: 'PURCHASE', quantity: '', reason: '' });
    this.showMovementModal.set(true);
  }

  onMovementSubmit() {
    this.movementForm.markAllAsTouched();
    if (this.movementForm.invalid) return;
    const cid = this.companyId;
    const item = this.selectedItem();
    if (!cid || !item) return;

    const v = this.movementForm.value;
    this.isLoading.set(true);
    this.inventoryService.createMovement(cid, {
      inventoryId: item.id,
      type: v.type as InventoryMovementType,
      quantity: Number(v.quantity),
      reason: v.reason!,
      reasonType: v.reasonType as InventoryReasonType,
    }).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.showMovementModal.set(false);
          this.selectedItem.set(null);
          this.loadInventory(this.inventoryPage(), this.inventoryPageSize());
          if (this.activeTab() === 'movements') {
            this.loadMovements(this.movementsPage(), this.movementsPageSize());
          } else {
            this.movementsTotal.set(0);
          }
        },
      });
  }

  openEditModal(item: any) {
    const raw = item._raw as InventoryItem;
    this.selectedItem.set(raw);
    this.editForm.patchValue({
      minStock: raw.minStock,
      isActive: raw.isActive,
    });
    this.showEditModal.set(true);
  }

  onEditSubmit() {
    this.editForm.markAllAsTouched();
    if (this.editForm.invalid) return;
    const cid = this.companyId;
    const item = this.selectedItem();
    if (!cid || !item) return;

    const v = this.editForm.value;
    this.isLoading.set(true);
    this.inventoryService.updateInventory(cid, item.id, {
      minStock: Number(v.minStock),
      isActive: v.isActive ?? true,
    }).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.showEditModal.set(false);
          this.selectedItem.set(null);
          this.loadInventory(this.inventoryPage(), this.inventoryPageSize());
          if (this.activeTab() === 'alerts') {
            this.loadAlerts(this.alertsPage(), this.alertsPageSize());
          }
        },
      });
  }

  openDeleteModal(item: any) {
    this.selectedItem.set(item._raw as InventoryItem);
    this.showDeleteModal.set(true);
  }

  onDeleteConfirm() {
    const cid = this.companyId;
    const item = this.selectedItem();
    if (!cid || !item) return;

    this.isLoading.set(true);
    this.inventoryService.deleteInventory(cid, item.id)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.showDeleteModal.set(false);
          this.selectedItem.set(null);
          this.loadInventory(this.inventoryPage(), this.inventoryPageSize());
        },
      });
  }

  onLoadMoreProducts() { this.loadProducts(this.productsPage() + 1); }

  closeAll() {
    this.showCreateModal.set(false);
    this.showMovementModal.set(false);
    this.showEditModal.set(false);
    this.showDeleteModal.set(false);
    this.selectedItem.set(null);
  }

  movTypeLabel(type: InventoryMovementType): string {
    const map: Record<InventoryMovementType, string> = {
      IN: 'Entrada', OUT: 'Salida', LOSS: 'Pérdida', TRANSFER: 'Transferencia',
    };
    return map[type] ?? type;
  }

  reasonTypeLabel(r: InventoryReasonType): string {
    const map: Record<InventoryReasonType, string> = {
      PURCHASE: 'Compra', SALE: 'Venta', RETURN: 'Devolución',
      ADJUSTMENT: 'Ajuste', DAMAGE: 'Daño', EXPIRED: 'Vencido', TRANSFER: 'Transferencia',
    };
    return map[r] ?? r;
  }

  isLowStock(row: any): boolean {
    return parseFloat(row.stock) <= parseFloat(row.minStock);
  }

  movTypeColor(type: InventoryMovementType): string {
    const map: Record<InventoryMovementType, string> = {
      IN: 'var(--color-success)',
      OUT: 'var(--color-secondary)',
      LOSS: 'var(--color-error)',
      TRANSFER: 'var(--color-warning)',
    };
    return map[type] ?? 'var(--color-neutral)';
  }
}
