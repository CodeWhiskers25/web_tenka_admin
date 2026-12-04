import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  finalize,
  forkJoin,
  Subject,
} from 'rxjs';

import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { ChipCustom } from '../../../shared/components/chip-custom/chip-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SpinnerCustom } from '../../../shared/components/spinner-custom/spinner-custom';
import { PageEvent, TableCustom } from '../../../shared/components/table-custom/table-custom';
import { MainService } from '../../../shared/services/main-service';
import { RoleService } from '../../services/role-service';
import { EmployeeService } from '../../services/employee-service';
import { CompanyService } from '../../services/company-service';
import { UserService } from '../../services/user-service';
import { Employee } from '../../interfaces/employee.interface';
import { Role } from '../../interfaces/role.interface';

@Component({
  selector: 'app-permission-page',
  imports: [
    ButtonCustom,
    ChipCustom,
    InputCustom,
    SpinnerCustom,
    TableCustom,
  ],
  templateUrl: './permission-page.html',
  styleUrl: './permission-page.scss',
})
export class PermissionPage {
  private roleService = inject(RoleService);
  private employeeService = inject(EmployeeService);
  private companyService = inject(CompanyService);
  private userService = inject(UserService);
  private mainService = inject(MainService);

  columns = [
    { key: 'userName', label: 'Usuario' },
    { key: 'fullName', label: 'Nombre completo' },
    { key: 'roleNames', label: 'Roles' },
  ];

  data = signal<Employee[]>([]);
  users = this.data;
  total = signal(0);
  page = signal(1);
  pageSize = signal(10);
  search = signal('');
  isLoadingUsers = signal(false);

  selectedAuthId = signal<number | null>(null);
  roles = signal<Role[]>([]);
  selectedRoleIds = signal<Set<number>>(new Set());
  isAssigning = signal(false);

  userLevel = this.userService.userLevel;

  assignableRoles = computed(() =>
    this.roles().filter((role) => this.userService.isRoleAssignable(role)),
  );

  selectedEmployee = computed(() =>
    this.data().find((e) => e.authId === this.selectedAuthId()) ?? null,
  );

  canRead = this.userService.hasPermission('permissions', 'R');
  canAssign = this.userService.hasPermission('permissions', 'C');

  private lastLoadedCompanyId: number | null = null;
  private search$ = new Subject<string>();

  constructor() {
    effect(() => {
      const companyId = this.companyService.activeCompany()?.id;
      if (companyId == null || companyId === this.lastLoadedCompanyId) return;

      this.lastLoadedCompanyId = companyId;
      this.search.set('');
      this.page.set(1);
      this.selectedAuthId.set(null);
      this.loadUsers(1, this.pageSize(), '');
    });

    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((term) => {
        this.search.set(term);
        this.page.set(1);
        this.loadUsers(1, this.pageSize(), term);
      });
  }

  loadUsers(page: number, limit: number, search: string = this.search()): void {
    const companyId = this.companyService.activeCompany()?.id;
    if (!companyId) return;

    this.isLoadingUsers.set(true);

    this.employeeService
      .getEmployees(companyId, page, limit, search)
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isLoadingUsers.set(false)),
      )
      .subscribe((resp) => {
        this.data.set(resp.employees);
        this.total.set(resp.total);
        this.page.set(resp.page ?? page);
        this.pageSize.set(resp.limit ?? limit);
      });
  }

  onSearch(value: string | number): void {
    this.search$.next(String(value));
  }

  onPageChange(event: PageEvent): void {
    this.loadUsers(event.page, event.pageSize);
  }

  selectUser(authId: number): void {
    this.selectedAuthId.set(authId);
    this.selectedRoleIds.set(new Set());

    forkJoin({
      roles: this.roleService.getRoles(1, 100),
      current: this.roleService.getUserRoles(authId),
    })
      .pipe(
        catchError(() => EMPTY),
      )
      .subscribe(({ roles, current }) => {
        if (this.selectedAuthId() !== authId) return;

        this.roles.set(roles.applications);
        const assignableIds = new Set(this.assignableRoles().map((role) => role.id));
        this.selectedRoleIds.set(
          new Set(current.roles.map((role) => role.id).filter((id) => assignableIds.has(id))),
        );
      });
  }

  toggleRole(id: number): void {
    this.selectedRoleIds.update((set) => {
      const next = new Set(set);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  isSelected(id: number): boolean {
    return this.selectedRoleIds().has(id);
  }

  isValidAssignment(): boolean {
    const level = this.userLevel();
    if (level == null) return false;

    const ids = [...this.selectedRoleIds()];
    if (ids.length === 0 || ids.length > 50) return false;

    const allPositiveIntegers = ids.every(
      (id) => Number.isInteger(id) && id > 0,
    );
    if (!allPositiveIntegers) return false;

    return ids.every((id) => {
      const role = this.roles().find((r) => r.id === id);
      return role != null && role.level >= 2 && role.level > level;
    });
  }

  clearSelection(): void {
    this.selectedAuthId.set(null);
    this.selectedRoleIds.set(new Set());
    this.roles.set([]);
  }

  onAssign(): void {
    const authId = this.selectedAuthId();
    if (
      !this.canAssign() ||
      authId == null ||
      !this.isValidAssignment() ||
      this.isAssigning()
    ) {
      return;
    }

    this.isAssigning.set(true);

    this.roleService
      .assignRoles(authId, { roleIds: [...this.selectedRoleIds()] })
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isAssigning.set(false)),
      )
      .subscribe(() => {
        this.mainService.successModal('Roles actualizados correctamente');
        this.selectedRoleIds.set(new Set());
        this.loadUsers(this.page(), this.pageSize());
      });
  }
}
