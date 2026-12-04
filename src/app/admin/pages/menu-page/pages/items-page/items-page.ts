import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { TableCustom, PageEvent } from '../../../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../../../shared/components/table-custom/table-cell-def.directive';
import { MenuService } from '../../../../services/menu-service';
import { UserService } from '../../../../services/user-service';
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
  private userService = inject(UserService);

  menuId = signal<number>(Number(this.route.snapshot.paramMap.get('menuId')));

  columns = [
    { key: 'code',        label: 'Código' },
    { key: 'name',        label: 'Nombre',      expand: true },
    { key: 'category',    label: 'Categoría' },
    { key: 'price',       label: 'Precio' },
    { key: 'unitMeasure', label: 'Unidad' },
    { key: 'isActive',    label: 'Activo' },
  ];

  data     = signal<MenuItem[]>([]);
  total    = signal(0);
  page     = signal(1);
  pageSize = signal(10);

  constructor() {
    this.loadItems(1, this.pageSize());
  }

  loadItems(page: number, limit: number) {
    const companyId = this.userService.profile()?.companyId;
    if (!companyId) return;

    this.menuService.getMenuItems(companyId, this.menuId(), page, limit).subscribe(resp => {
      this.data.set(resp.menus);
      this.total.set(resp.total);
    });
  }

  onPageChange(event: PageEvent) {
    this.loadItems(event.page, event.pageSize);
  }

  goBack() {
    this.router.navigateByUrl('/admin/menu');
  }
}
