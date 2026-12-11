import { Component, inject, signal } from '@angular/core';
import { map } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { TableCustom, PageEvent } from '../../../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../../../shared/components/table-custom/table-cell-def.directive';
import { MenuService } from '../../../../services/menu-service';
import { createCompanyScopedList } from '../../../../../shared/utils/create-company-scoped-list.util';
import { MenuItem } from '../../../../interfaces/menu-item.interface';

@Component({
  selector: 'app-items-page',
  imports: [ButtonCustom, TableCustom, BadgeCustom, TableCellDef],
  templateUrl: './items-page.html',
  styleUrl: './items-page.scss'
})
export class ItemsPage {
  private route       = inject(ActivatedRoute);
  private router      = inject(Router);
  private menuService = inject(MenuService);

  menuId = signal<number>(Number(this.route.snapshot.paramMap.get('menuId')));

  columns = [
    { key: 'code',        label: 'Código' },
    { key: 'name',        label: 'Nombre',      expand: true },
    { key: 'category',    label: 'Categoría' },
    { key: 'price',       label: 'Precio' },
    { key: 'unitMeasure', label: 'Unidad' },
    { key: 'isActive',    label: 'Activo' },
  ];

  itemList = createCompanyScopedList<{ page: number; limit: number }, MenuItem>({
    fetch: (companyId, params) =>
      this.menuService
        .getMenuItems(companyId, this.menuId(), params.page, params.limit)
        .pipe(map(resp => ({ items: resp.menus, total: resp.total }))),
    errorMessage: 'No se pudo cargar la lista de items.',
  });
  data     = this.itemList.items;
  total    = this.itemList.total;
  page     = signal(1);
  pageSize = signal(10);

  constructor() {
    this.itemList.reload({ page: 1, limit: this.pageSize() });
  }

  onPageChange(event: PageEvent) {
    this.itemList.reload({ page: event.page, limit: event.pageSize });
  }

  goBack() {
    this.router.navigateByUrl('/admin/menu');
  }
}
