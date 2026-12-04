import { effect, inject, Injectable, signal } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { CompanyService } from './company-service';

@Injectable({
  providedIn: 'root'
})
export class BranchCountService {
  private companyService = inject(CompanyService);

  branchCount = signal<number>(0);

  constructor() {
    effect((onCleanup) => {
      const company = this.companyService.activeCompany();
      if (!company) {
        this.branchCount.set(0);
        return;
      }
      const subscription = this.companyService
        .getBranches(company.id, 1, 1)
        .pipe(
          map((resp) => resp.total ?? 0),
          catchError(() => of(0)),
        )
        .subscribe((total) => this.branchCount.set(total));
      onCleanup(() => subscription.unsubscribe());
    });
  }
}
