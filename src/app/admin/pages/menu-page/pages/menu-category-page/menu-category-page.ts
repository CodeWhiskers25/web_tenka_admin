import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize, map, Subject } from 'rxjs';
import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../../../shared/components/input-custom/input-custom';
import { SwitchCustom } from '../../../../../shared/components/switch-custom/switch-custom';
import { TableCustom, PageEvent } from '../../../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../../../shared/components/table-custom/table-cell-def.directive';
import { createCompanyScopedList } from '../../../../../shared/utils/create-company-scoped-list.util';
import { MenuCategoryService } from '../../../../services/menu-category-service';
import { UserService } from '../../../../services/user-service';
import { MenuCategory } from '../../../../interfaces/menu-category.interface';
import { MenuCategoryListParams } from '../../../../interfaces/menu-category-list-params.interface';

@Component({
  selector: 'app-menu-category-page',
  imports: [ButtonCustom, InputCustom, SwitchCustom, TableCustom, BadgeCustom, TableCellDef, ReactiveFormsModule],
  templateUrl: './menu-category-page.html',
  styleUrl: './menu-category-page.scss'
})
export class MenuCategoryPage {
  private route               = inject(ActivatedRoute);
  private router              = inject(Router);
  private fb                  = inject(FormBuilder);
  private menuCategoryService = inject(MenuCategoryService);
  private userService         = inject(UserService);

  menuId = signal<number>(Number(this.route.snapshot.paramMap.get('menuId')));

  columns = [
    { key: 'name',     label: 'Nombre', expand: true, sentenceCase: true },
    { key: 'isActive', label: 'Activo' },
  ];

  categoryList = createCompanyScopedList<MenuCategoryListParams, MenuCategory>({
    fetch: (companyId, params) =>
      this.menuCategoryService
        .getMenuCategories(companyId, this.menuId(), params.page, params.limit, params.search)
        .pipe(map(resp => ({ items: resp.categories, total: resp.total }))),
    errorMessage: 'No se pudo cargar la lista de categorías del menú.',
  });

  data             = this.categoryList.items;
  total            = this.categoryList.total;
  page             = signal(1);
  pageSize         = signal(25);
  showModal        = signal(false);
  isLoading        = signal(false);
  selectedCategory = signal<MenuCategory | null>(null);
  search           = signal('');
  private search$  = new Subject<string>();

  canCreate    = this.userService.hasPermission('menu_category', 'C');
  canUpdate    = this.userService.hasPermission('menu_category', 'U');
  canDelete    = this.userService.hasPermission('menu_category', 'D');
  canViewItems = this.userService.hasPermission('menu_item', 'R');

  get isEditMode() { return this.selectedCategory() !== null; }

  form = this.fb.group({
    name:     ['', Validators.required],
    isActive: [true],
  });

  constructor() {
    this.loadCategories(1, this.pageSize());
    this.search$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(term => {
      this.search.set(term);
      this.page.set(1);
      this.loadCategories(1, this.pageSize(), term);
    });
  }

  loadCategories(page: number, limit: number, search: string = this.search()) {
    this.categoryList.reload({ page, limit, search });
  }

  reloadCurrent() {
    this.loadCategories(this.page(), this.pageSize());
  }

  onSearch(value: string | number) {
    this.search$.next(String(value));
  }

  onPageChange(event: PageEvent) {
    this.loadCategories(event.page, event.pageSize, this.search());
  }

  newCategory() {
    this.selectedCategory.set(null);
    this.form.reset({ name: '', isActive: true });
    this.showModal.set(true);
  }

  editCategory(category: MenuCategory) {
    this.selectedCategory.set(category);
    this.form.patchValue({ name: category.name, isActive: category.isActive });
    this.showModal.set(true);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const companyId = this.categoryList.companyId();
    if (!companyId) return;
    const v = this.form.value;
    this.isLoading.set(true);
    const request$ = this.isEditMode
      ? this.menuCategoryService.updateMenuCategory(companyId, this.menuId(), this.selectedCategory()!.id, {
          name: v.name!,
          isActive: v.isActive ?? true,
        })
      : this.menuCategoryService.createMenuCategory(companyId, this.menuId(), v.name!);
    request$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => {
        this.onCancel();
        this.reloadCurrent();
      },
      error: (err: unknown) => console.error('Error al guardar categoría del menú:', err),
    });
  }

  onCancel() {
    this.form.reset();
    this.selectedCategory.set(null);
    this.showModal.set(false);
  }

  toggleActive(category: MenuCategory) {
    const companyId = this.categoryList.companyId();
    if (!companyId) return;
    this.menuCategoryService
      .updateMenuCategory(companyId, this.menuId(), category.id, { isActive: !category.isActive })
      .subscribe({
        next: () => this.reloadCurrent(),
        error: (err: unknown) => console.error('Error al cambiar estado:', err),
      });
  }

  deleteCategory(category: MenuCategory) {
    const companyId = this.categoryList.companyId();
    if (!companyId) return;
    this.menuCategoryService.deleteMenuCategory(companyId, this.menuId(), category.id).subscribe({
      next: () => this.reloadCurrent(),
      error: (err: unknown) => console.error('Error al eliminar categoría del menú:', err),
    });
  }

  viewItems(category?: MenuCategory) {
    const extras = category ? { queryParams: { menuCategoryId: category.id } } : {};
    this.router.navigate(['/admin/menu', this.menuId(), 'items'], extras);
  }

  goBack() {
    this.router.navigateByUrl('/admin/menu');
  }
}
