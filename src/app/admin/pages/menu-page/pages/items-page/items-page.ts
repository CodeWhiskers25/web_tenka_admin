import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, map } from 'rxjs';
import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../../../shared/components/select-custom/select-custom';
import { SwitchCustom } from '../../../../../shared/components/switch-custom/switch-custom';
import { TableCustom, PageEvent } from '../../../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../../../shared/components/table-custom/table-cell-def.directive';
import { SelectOption } from '../../../../../shared/interfaces/select-option.interface';
import { createCompanyScopedList } from '../../../../../shared/utils/create-company-scoped-list.util';
import { MenuItemService } from '../../../../services/menu-item-service';
import { MenuCategoryService } from '../../../../services/menu-category-service';
import { ProductService } from '../../../../services/product-service';
import { UserService } from '../../../../services/user-service';
import { ModifierGroupsView } from '../../../../components/modifier-group-view/modifier-group-view';
import { SelectionValidatorPanel } from '../../../../components/selection-validator-panel/selection-validator-panel';
import { AlertCustom } from '../../../../../shared/components/alert-custom/alert-custom';
import { MenuItem } from '../../../../interfaces/menu-item.interface';
import { MenuItemListParams } from '../../../../interfaces/menu-item-list-params.interface';
import { MenuCategory } from '../../../../interfaces/menu-category.interface';
import { Product } from '../../../../interfaces/product.interface';
import { toSentenceCase } from '../../../../../shared/utils/to-sentence-case.util';

const ALL_CATEGORIES = 0;
const CATALOG_PAGE_SIZE = 100;

@Component({
  selector: 'app-items-page',
  imports: [ButtonCustom, InputCustom, SelectCustom, SwitchCustom, TableCustom, BadgeCustom, TableCellDef, ModifierGroupsView, SelectionValidatorPanel, AlertCustom, ReactiveFormsModule],
  templateUrl: './items-page.html',
  styleUrl: './items-page.scss'
})
export class ItemsPage {
  private route               = inject(ActivatedRoute);
  private router              = inject(Router);
  private fb                  = inject(FormBuilder);
  private menuItemService     = inject(MenuItemService);
  private menuCategoryService = inject(MenuCategoryService);
  private productService      = inject(ProductService);
  private userService         = inject(UserService);

  menuId = signal<number>(Number(this.route.snapshot.paramMap.get('menuId')));
  categoryFilter = signal<number>(Number(this.route.snapshot.queryParamMap.get('menuCategoryId')) || ALL_CATEGORIES);

  columns = [
    { key: 'productName',  label: 'Producto', expand: true, sentenceCase: true },
    { key: 'categoryName', label: 'Categoría', sentenceCase: true },
    { key: 'price',        label: 'Precio' },
    { key: 'isActive',     label: 'Activo' },
  ];

  itemList = createCompanyScopedList<MenuItemListParams, MenuItem>({
    fetch: (companyId, params) =>
      this.menuItemService
        .getMenuItems(companyId, this.menuId(), params.page, params.limit, params.menuCategoryId)
        .pipe(map(resp => ({ items: resp.items, total: resp.total }))),
    errorMessage: 'No se pudo cargar la lista de items.',
  });

  categories = signal<MenuCategory[]>([]);
  products   = signal<Product[]>([]);

  rows = computed(() => {
    const categoryNames = new Map(this.categories().map(c => [c.id, c.name]));
    const productNames = new Map(this.products().map(p => [p.id, p.name]));
    return this.itemList.items().map(item => ({
      ...item,
      productName: productNames.get(item.productId) ?? `Producto #${item.productId}`,
      categoryName: categoryNames.get(item.menuCategoryId) ?? `Categoría #${item.menuCategoryId}`,
    }));
  });

  categoryFilterOptions = computed<SelectOption[]>(() => [
    { value: ALL_CATEGORIES, label: 'Todas las categorías' },
    ...this.categories().map(c => ({ value: c.id, label: toSentenceCase(c.name) })),
  ]);
  categoryOptions = computed<SelectOption[]>(() =>
    this.categories().filter(c => c.isActive).map(c => ({ value: c.id, label: toSentenceCase(c.name) })),
  );
  productOptions = computed<SelectOption[]>(() =>
    this.products().filter(p => p.isActive).map(p => ({ value: p.id, label: `${p.code} - ${toSentenceCase(p.name)}` })),
  );

  total     = this.itemList.total;
  page      = signal(1);
  pageSize  = signal(10);
  showModal = signal(false);
  isLoading = signal(false);
  selectedItem = signal<MenuItem | null>(null);

  canCreate = this.userService.hasPermission('menu_item', 'C');
  canUpdate = this.userService.hasPermission('menu_item', 'U');
  canDelete = this.userService.hasPermission('menu_item', 'D');

  canValidateSelection = this.userService.hasPermission('modifier_selection', 'R');
  validatingItemId = signal<number | null>(null);
  selectionNotice = signal<string | null>(null);
  validatingItem = computed(() => this.rows().find(item => item.id === this.validatingItemId()) ?? null);

  get isEditMode() { return this.selectedItem() !== null; }

  filterControl = this.fb.control<number>(this.categoryFilter());

  form = this.fb.group({
    menuCategoryId: [null as number | null, Validators.required],
    productId:      [null as number | null, Validators.required],
    price:          [null as number | null, [Validators.required, Validators.min(0)]],
    isActive:       [true],
  });

  constructor() {
    this.loadItems(1, this.pageSize());
    effect(() => {
      if (this.itemList.companyId() === null) return;
      untracked(() => this.loadCatalogs());
    });
  }

  private loadCatalogs() {
    const companyId = this.itemList.companyId();
    if (!companyId) return;
    this.menuCategoryService
      .getMenuCategories(companyId, this.menuId(), 1, CATALOG_PAGE_SIZE)
      .subscribe(resp => this.categories.set(resp.categories));
    this.productService
      .getProducts(companyId, 1, CATALOG_PAGE_SIZE, '', '', undefined, true)
      .subscribe(resp => this.products.set(resp.products));
  }

  loadItems(page: number, limit: number) {
    const menuCategoryId = this.categoryFilter() || null;
    this.itemList.reload({ page, limit, menuCategoryId });
  }

  reloadCurrent() {
    this.loadItems(this.page(), this.pageSize());
  }

  onCategoryFilterChange(value: string | number) {
    this.categoryFilter.set(Number(value));
    this.page.set(1);
    this.loadItems(1, this.pageSize());
  }

  onPageChange(event: PageEvent) {
    this.loadItems(event.page, event.pageSize);
  }

  newItem() {
    this.selectedItem.set(null);
    this.form.reset({ menuCategoryId: this.categoryFilter() || null, productId: null, price: null, isActive: true });
    this.form.controls.menuCategoryId.enable();
    this.showModal.set(true);
  }

  editItem(item: MenuItem) {
    this.selectedItem.set(item);
    this.form.reset({
      menuCategoryId: item.menuCategoryId,
      productId: item.productId,
      price: item.price,
      isActive: item.isActive,
    });
    this.form.controls.menuCategoryId.disable();
    this.showModal.set(true);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const companyId = this.itemList.companyId();
    if (!companyId) return;
    const v = this.form.getRawValue();
    const price = Number(v.price);
    this.isLoading.set(true);
    const current = this.selectedItem();
    const request$ = current
      ? this.menuItemService.updateMenuItem(companyId, this.menuId(), current.menuCategoryId, current.id, {
          price,
          productId: v.productId!,
          isActive: v.isActive ?? true,
        })
      : this.menuItemService.createMenuItem(companyId, this.menuId(), v.menuCategoryId!, {
          price,
          productId: v.productId!,
        });
    request$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => {
        this.onCancel();
        this.reloadCurrent();
      },
      error: (err: unknown) => console.error('Error al guardar item del menú:', err),
    });
  }

  onCancel() {
    this.form.reset();
    this.selectedItem.set(null);
    this.showModal.set(false);
  }

  toggleActive(item: MenuItem) {
    const companyId = this.itemList.companyId();
    if (!companyId) return;
    this.menuItemService
      .updateMenuItem(companyId, this.menuId(), item.menuCategoryId, item.id, { isActive: !item.isActive })
      .subscribe({
        next: () => this.reloadCurrent(),
        error: (err: unknown) => console.error('Error al cambiar estado:', err),
      });
  }

  deleteItem(item: MenuItem) {
    const companyId = this.itemList.companyId();
    if (!companyId) return;
    this.menuItemService.deleteMenuItem(companyId, this.menuId(), item.menuCategoryId, item.id).subscribe({
      next: () => this.reloadCurrent(),
      error: (err: unknown) => console.error('Error al eliminar item del menú:', err),
    });
  }

  openSelectionValidator(item: MenuItem) {
    this.selectionNotice.set(null);
    this.validatingItemId.set(item.id);
  }

  closeSelectionValidator(message: string | null) {
    this.validatingItemId.set(null);
    this.selectionNotice.set(message);
  }

  goBack() {
    this.router.navigate(['/admin/menu', this.menuId(), 'categories']);
  }
}
