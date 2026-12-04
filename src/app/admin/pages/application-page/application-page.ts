import { Component, inject, signal } from '@angular/core';
import { catchError, EMPTY, finalize } from 'rxjs';

import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { SpinnerCustom } from '../../../shared/components/spinner-custom/spinner-custom';
import { PageEvent, TableCustom } from '../../../shared/components/table-custom/table-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { ApplicationService } from '../../services/application-service';
import { Application } from '../../interfaces/application.interface';

@Component({
  selector: 'app-application-page',
  imports: [BadgeCustom, SpinnerCustom, TableCustom, TableCellDef],
  templateUrl: './application-page.html',
  styleUrl: './application-page.scss',
})
export class ApplicationPage {
  private applicationService = inject(ApplicationService);

  columns = [
    { key: 'name', label: 'Nombre' },
    { key: 'description', label: 'Descripción' },
    { key: 'isActive', label: 'Activo' },
  ];

  data = signal<Application[]>([]);
  total = signal(0);
  page = signal(1);
  pageSize = signal(10);
  isLoading = signal(false);

  constructor() {
    this.loadApplications(this.page(), this.pageSize());
  }

  loadApplications(page: number, limit: number): void {
    this.isLoading.set(true);

    this.applicationService
      .getApplications(page, limit)
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((resp) => {
        this.data.set(resp.items);
        this.total.set(resp.total);
        this.page.set(resp.page ?? page);
        this.pageSize.set(resp.limit ?? limit);
      });
  }

  onPageChange(event: PageEvent): void {
    this.loadApplications(event.page, event.pageSize);
  }
}
