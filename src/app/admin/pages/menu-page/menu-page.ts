import { Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, finalize, map, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TableCustom, PageEvent } from '../../../shared/components/table-custom/table-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { MenuService } from '../../services/menu-service';
import { UserService } from '../../services/user-service';
import { Menu } from '../../interfaces/menu.interface';
import { createCompanyScopedList } from '../../../shared/utils/create-company-scoped-list.util';
import { CatalogCloneAccessService } from '../../services/catalog-clone-access-service';
import { CatalogClonePanel } from '../../components/catalog-clone-panel/catalog-clone-panel';
import { isCloned } from '../../utils/is-cloned.util';
import { MenuListParams } from '../../interfaces/menu-list-params.interface';

@Component({
  selector: 'app-menu-page',
  imports: [TableCustom, ButtonCustom, InputCustom, BadgeCustom, TableCellDef, ReactiveFormsModule, SwitchCustom, CatalogClonePanel],
  templateUrl: './menu-page.html',
  styleUrl: './menu-page.scss'
})
export class MenuPage {
  private menuService = inject(MenuService);
  private userService = inject(UserService);
  private fb          = inject(FormBuilder);
  private cloneAccess = inject(CatalogCloneAccessService);
  private router      = inject(Router);

  columns = [
    { key: 'name',     label: 'Nombre', expand: true },
    { key: 'isActive', label: 'Activo' },
  ];

  menuList = createCompanyScopedList<MenuListParams, Menu>({
    fetch: (companyId, params) =>
      this.menuService
        .getMenus(companyId, params.page, params.limit, params.search)
        .pipe(map(resp => ({ items: resp.menus, total: resp.total }))),
    errorMessage: 'No se pudo cargar la lista de menús.',
  });

  data         = this.menuList.items;
  total        = this.menuList.total;
  page         = signal(1);
  pageSize     = signal(25);
  showModal    = signal(false);
  isLoading    = signal(false);
  selectedMenu = signal<Menu | null>(null);
  search       = signal('');

  private search$ = new Subject<string>();

  canCreate = this.userService.hasPermission('menu', 'C');
  canUpdate = this.userService.hasPermission('menu', 'U');
  canClone  = this.cloneAccess.canClone('menu');
  isCloned  = isCloned;

  clonePanel = viewChild(CatalogClonePanel);

  get isEditMode() { return this.selectedMenu() !== null; }

  form = this.fb.group({
    name:     ['', Validators.required],
    isActive: [true],
  });

  constructor() {
    this.loadMenus(1, this.pageSize());

    this.search$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(term => {
      this.search.set(term);
      this.page.set(1);
      this.loadMenus(1, this.pageSize(), term);
    });
  }

  loadMenus(page: number, limit: number, search: string = this.search()) {
    this.menuList.reload({ page, limit, search });
  }

  reloadCurrent() {
    this.loadMenus(this.page(), this.pageSize());
  }

  sendToBranch(menu: Menu) {
    this.clonePanel()?.open(menu);
  }

  onSearch(value: string | number) {
    this.search$.next(String(value));
  }

  onPageChange(event: PageEvent) {
    this.loadMenus(event.page, event.pageSize, this.search());
  }

  viewMenu(menu: Menu) {
    this.router.navigateByUrl(`/admin/menu/${menu.id}/items`);
  }

  newMenu() {
    this.selectedMenu.set(null);
    this.form.reset({ name: '', isActive: true });
    this.showModal.set(true);
  }

  editMenu(menu: Menu) {
    this.selectedMenu.set(menu);
    this.form.patchValue({ name: menu.name, isActive: menu.isActive });
    this.showModal.set(true);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const companyId = this.menuList.companyId();
    if (!companyId) return;

    const v = this.form.value;
    this.isLoading.set(true);

    const request$ = this.isEditMode
      ? this.menuService.updateMenu(companyId, this.selectedMenu()!.id, {
          name: v.name!,
          isActive: v.isActive ?? true,
        })
      : this.menuService.createMenu(companyId, v.name!);

    request$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => {
        this.form.reset();
        this.showModal.set(false);
        this.selectedMenu.set(null);
        this.loadMenus(this.page(), this.pageSize());
      },
      error: (err: unknown) => console.error('Error al guardar menú:', err),
    });
  }

  onCancel() {
    this.form.reset();
    this.selectedMenu.set(null);
    this.showModal.set(false);
  }

  toggleActive(menu: Menu) {
    const companyId = this.menuList.companyId();
    if (!companyId) return;

    this.menuService.updateMenu(companyId, menu.id, {
      name: menu.name,
      isActive: !menu.isActive,
    }).subscribe({
      next: () => this.loadMenus(this.page(), this.pageSize()),
      error: (err: unknown) => console.error('Error al cambiar estado:', err),
    });
  }

  deleteMenu(menu: Menu) {
    const companyId = this.menuList.companyId();
    if (!companyId) return;

    this.menuService.deleteMenu(companyId, menu.id).subscribe({
      next: () => this.loadMenus(this.page(), this.pageSize()),
      error: (err: unknown) => console.error('Error al eliminar menú:', err),
    });
  }
}
