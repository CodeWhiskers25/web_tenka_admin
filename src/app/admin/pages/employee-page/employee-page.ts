import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, EMPTY, finalize, Subject } from 'rxjs';

import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { PageEvent, TableCustom } from '../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { SpinnerCustom } from '../../../shared/components/spinner-custom/spinner-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { MainService } from '../../../shared/services/main-service';
import { UserService } from '../../services/user-service';
import { CompanyService } from '../../services/company-service';
import { EmployeeService } from '../../services/employee-service';
import { RoleService } from '../../services/role-service';
import { Employee } from '../../interfaces/employee.interface';
import { Role } from '../../interfaces/role.interface';
import { FormEmployee } from './components/form-employee/form-employee';
import { TransferEmployee } from './components/transfer-employee/transfer-employee';
import { RoleSelector } from './components/role-selector/role-selector';

@Component({
  selector: 'app-employee-page',
  imports: [
    ButtonCustom,
    InputCustom,
    TableCustom,
    BadgeCustom,
    SpinnerCustom,
    TableCellDef,
    FormEmployee,
    TransferEmployee,
    RoleSelector,
  ],
  templateUrl: './employee-page.html',
  styleUrl: './employee-page.scss',
})
export class EmployeePage {
  private userService = inject(UserService);
  private companyService = inject(CompanyService);
  private employeeService = inject(EmployeeService);
  private mainService = inject(MainService);
  private roleService = inject(RoleService);

  columns = [
    { key: 'userName', label: 'Usuario' },
    { key: 'document', label: 'Documento' },
    { key: 'fullName', label: 'Nombre completo' },
    { key: 'roleNames', label: 'Roles' },
    { key: 'isActive', label: 'Activo' },
  ];

  data = signal<Employee[]>([]);
  total = signal(0);
  page = signal(1);
  pageSize = signal(10);
  search = signal('');
  isLoading = signal(false);

  showCreate = signal(false);
  showTransfer = signal(false);
  showAssignRoles = signal(false);
  selectedEmployee = signal<Employee | null>(null);

  assignableRoles = signal<Role[]>([]);
  isLoadingRoles = signal(false);

  selectedRoleIds = signal<number[]>([]);
  isAssigning = signal(false);

  companyId = computed(() => this.companyService.activeCompany()?.id ?? 0);

  private lastLoadedCompanyId: number | null = null;

  canRead = this.userService.hasPermission('employee', 'R');
  canCreate = this.userService.hasPermission('employee', 'C');
  canTransfer = this.userService.hasPermission('employee', 'U');
  canAssignRoles = this.userService.hasPermission('employee', 'U');
  canToggleActive = this.userService.hasPermission('employee', 'U');
  togglingAuthId = signal<number | null>(null);

  private search$ = new Subject<string>();

  constructor() {
    effect(() => {
      const companyId = this.companyService.activeCompany()?.id;
      if (companyId == null || companyId === this.lastLoadedCompanyId) return;

      this.lastLoadedCompanyId = companyId;
      this.search.set('');
      this.page.set(1);
      this.loadEmployees(1, this.pageSize(), '');
    });

    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((term) => {
        this.search.set(term);
        this.page.set(1);
        this.loadEmployees(1, this.pageSize(), term);
      });
  }

  loadEmployees(
    page: number,
    limit: number,
    search: string = this.search(),
  ): void {
    const companyId = this.companyService.activeCompany()?.id;
    if (!companyId) return;

    this.isLoading.set(true);

    this.employeeService.getEmployees(companyId, page, limit, search).subscribe({
      next: (resp) => {
        this.data.set(resp.employees);
        this.total.set(resp.total);
        this.page.set(resp.page ?? page);
        this.pageSize.set(resp.limit ?? limit);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  onSearch(value: string | number): void {
    this.search$.next(String(value));
  }

  onPageChange(event: PageEvent): void {
    this.loadEmployees(event.page, event.pageSize);
  }

  newEmployee(): void {
    if (!this.canCreate()) {
      this.showPermissionError();
      return;
    }
    this.showCreate.set(true);
    this.loadAssignableRoles();
  }

  openTransfer(employee: Employee): void {
    if (!this.canTransfer()) {
      this.showPermissionError();
      return;
    }
    this.selectedEmployee.set(employee);
    this.showTransfer.set(true);
  }

  openAssignRoles(employee: Employee): void {
    if (!this.canAssignRoles()) {
      this.showPermissionError();
      return;
    }
    this.selectedEmployee.set(employee);
    this.selectedRoleIds.set([]);
    this.showAssignRoles.set(true);
    this.loadAssignableRoles();
    this.loadCurrentRoles(employee.authId);
  }

  toggleActive(employee: Employee): void {
    if (!this.canToggleActive()) {
      this.showPermissionError();
      return;
    }
    if (this.togglingAuthId() !== null) return;
    this.togglingAuthId.set(employee.authId);
    this.employeeService
      .toggleActive(employee.authId)
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.togglingAuthId.set(null)),
      )
      .subscribe((resp) => {
        this.mainService.successModal(resp.msg);
        this.data.update((employees) =>
          employees.map((item) =>
            item.authId === employee.authId ? { ...item, isActive: resp.isActive } : item,
          ),
        );
      });
  }

  onAssignRolesChange(roleIds: number[]): void {
    this.selectedRoleIds.set(roleIds);
  }

  onAssignRoles(): void {
    const employee = this.selectedEmployee();
    if (
      !this.canAssignRoles() ||
      employee == null ||
      this.selectedRoleIds().length === 0 ||
      this.isAssigning()
    ) {
      return;
    }

    this.isAssigning.set(true);

    this.roleService
      .assignRoles(employee.authId, { roleIds: [...new Set(this.selectedRoleIds())] })
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isAssigning.set(false)),
      )
      .subscribe(() => {
        this.mainService.successModal('Roles actualizados correctamente');
        this.resetAssignRolesModal();
        this.loadEmployees(this.page(), this.pageSize());
      });
  }

  onAssignRolesCancel(): void {
    this.resetAssignRolesModal();
  }

  private resetAssignRolesModal(): void {
    this.showAssignRoles.set(false);
    this.selectedEmployee.set(null);
    this.selectedRoleIds.set([]);
    this.assignableRoles.set([]);
  }

  onCreateCancel(): void {
    this.resetCreateModal();
  }

  onEmployeeCreated(): void {
    this.resetCreateModal();
    this.mainService.successModal('Empleado creado correctamente');
    this.loadEmployees(this.page(), this.pageSize());
  }

  private loadCurrentRoles(authId: number): void {
    this.roleService
      .getUserRoles(authId)
      .pipe(catchError(() => EMPTY))
      .subscribe((resp) =>
        this.selectedRoleIds.set(resp.roles.map((role) => role.id)),
      );
  }

  private loadAssignableRoles(): void {
    this.isLoadingRoles.set(true);

    this.roleService
      .getRoles(1, 100)
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isLoadingRoles.set(false)),
      )
      .subscribe((resp) =>
        this.assignableRoles.set(
          resp.applications.filter((role) => this.userService.isRoleAssignable(role)),
        ),
      );
  }

  private resetCreateModal(): void {
    this.showCreate.set(false);
    this.assignableRoles.set([]);
  }

  onTransferred(): void {
    this.showTransfer.set(false);
    this.selectedEmployee.set(null);
    this.mainService.successModal('Transferencia realizada correctamente');
    this.loadEmployees(this.page(), this.pageSize());
  }

  onTransferCancel(): void {
    this.showTransfer.set(false);
    this.selectedEmployee.set(null);
  }

  private showPermissionError(): void {
    this.mainService.errorModal('No tienes permiso para realizar esta operación');
  }
}
