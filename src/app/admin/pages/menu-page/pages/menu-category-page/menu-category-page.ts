import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { TableCustom, PageEvent } from '../../../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../../../shared/components/table-custom/table-cell-def.directive';

@Component({
  selector: 'app-menu-category-page',
  imports: [ButtonCustom, TableCustom, BadgeCustom, TableCellDef],
  templateUrl: './menu-category-page.html',
  styleUrl: './menu-category-page.scss'
})
export class MenuCategoryPage {
  private route  = inject(ActivatedRoute);
  private router = inject(Router);

  menuId = signal<number>(Number(this.route.snapshot.paramMap.get('menuId')));

  columns = [
    { key: 'name',     label: 'Nombre', expand: true },
    { key: 'isActive', label: 'Activo' },
  ];

  data     = signal<any[]>([]);
  total    = signal(0);
  page     = signal(1);
  pageSize = signal(25);

  goBack() {
    this.router.navigateByUrl('/admin/menu');
  }

  onPageChange(event: PageEvent) {
  }
}
