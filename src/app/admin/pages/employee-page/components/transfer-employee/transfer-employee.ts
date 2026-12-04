import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, EMPTY, finalize } from 'rxjs';

import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import {
  SelectOption,
  SelectPaginatedCustom,
} from '../../../../../shared/components/select-paginated-custom/select-paginated-custom';
import { MainService } from '../../../../../shared/services/main-service';
import { getControl } from '../../../../../shared/utils/form-utils';
import { CompanyService } from '../../../../services/company-service';
import { EmployeeService } from '../../../../services/employee-service';
import { Branch } from '../../../../interfaces/branch.interface';
import { Employee } from '../../../../interfaces/employee.interface';

const BRANCHES_PAGE_SIZE = 10;

@Component({
  selector: 'app-transfer-employee',
  imports: [ReactiveFormsModule, ButtonCustom, SelectPaginatedCustom],
  templateUrl: './transfer-employee.html',
  styleUrl: './transfer-employee.scss',
})
export class TransferEmployee implements OnInit {
  private fb = inject(FormBuilder);
  private employeeService = inject(EmployeeService);
  private companyService = inject(CompanyService);
  private mainService = inject(MainService);

  employee = input<Employee | null>(null);
  companyId = input.required<number>();

  transferred = output<void>();
  cancel = output<void>();

  options = signal<SelectOption[]>([]);
  isLoading = signal(false);
  hasMore = signal(false);
  isSubmitting = signal(false);

  private page = signal(1);

  form = this.fb.group({
    newCompanyId: [
      null as number | null,
      [Validators.required, Validators.min(1)],
    ],
  });

  private authId = computed(() => this.employee()?.authId ?? 0);

  canConfirm = computed(() => {
    const authId = this.authId();
    const newCompanyId = this.form.controls.newCompanyId.value ?? 0;
    const belongsToOptions = this.options().some(
      (option) => option.value === newCompanyId,
    );

    return (
      authId > 0 &&
      newCompanyId > 0 &&
      belongsToOptions &&
      newCompanyId !== this.companyId() &&
      !this.isSubmitting()
    );
  });

  ngOnInit(): void {
    this.loadBranches();
  }

  getControl(name: keyof typeof this.form.controls): FormControl {
    return getControl(this.form, name);
  }

  onLoadMore(): void {
    if (this.isLoading() || !this.hasMore()) return;
    this.page.update((current) => current + 1);
    this.loadBranches();
  }

  onConfirm(): void {
    if (!this.canConfirm()) return;

    const authId = this.authId();
    const newCompanyId = this.form.controls.newCompanyId.value!;
    this.isSubmitting.set(true);

    this.employeeService
      .transferEmployee(this.companyId(), { authId, newCompanyId })
      .pipe(
        catchError((err: HttpErrorResponse) => {
          this.showError(err);
          return EMPTY;
        }),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: () => this.transferred.emit(),
      });
  }

  onCancel(): void {
    this.cancel.emit();
  }

  private loadBranches(): void {
    this.isLoading.set(true);

    this.companyService
      .getBranches(this.companyId(), this.page(), BRANCHES_PAGE_SIZE, '')
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe((response) => {
        const nuevas: SelectOption[] = response.branches
          .filter((branch): branch is Branch & { id: number } => branch.id != null)
          .map((branch) => ({ value: branch.id, label: branch.name }));

        this.options.update((actuales) => [...actuales, ...nuevas]);
        this.hasMore.set(response.hasNextPage);
      });
  }

  private showError(err: HttpErrorResponse): void {
    const errorMsg =
      err.status === 404
        ? 'El empleado no se encuentra registrado'
        : 'No se pudo completar la transferencia';

    this.mainService.errorModal(errorMsg);
  }
}
