import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, distinctUntilChanged, EMPTY, filter, finalize, Observable, switchMap, tap } from 'rxjs';

import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { SpinnerCustom } from '../../../shared/components/spinner-custom/spinner-custom';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { PageEvent, TableCustom } from '../../../shared/components/table-custom/table-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { MainService } from '../../../shared/services/main-service';
import { RoleService } from '../../services/role-service';
import { UserService } from '../../services/user-service';
import { CompanyService } from '../../services/company-service';
import { Role } from '../../interfaces/role.interface';
import { RoleCreateRequest } from '../../interfaces/role-create-request.interface';
import { RoleUpdateRequest } from '../../interfaces/role-update-request.interface';
import { toRoleScope } from '../../mappers/role-scope.mapper';
import { FormRole } from './components/form-role/form-role';
import { RolePermissionsPanel } from './components/role-permissions-panel/role-permissions-panel';

@Component({
  selector: 'app-rol-page',
  imports: [
    ButtonCustom,
    BadgeCustom,
    SpinnerCustom,
    ModalCustom,
    TableCustom,
    TableCellDef,
    FormRole,
    RolePermissionsPanel,
  ],
  templateUrl: './rol-page.html',
  styleUrl: './rol-page.scss',
})
export class RolPage {
  private roleService = inject(RoleService);
  private userService = inject(UserService);
  private mainService = inject(MainService);
  private companyService = inject(CompanyService);

  columns = [
    { key: 'name', label: 'Nombre' },
    { key: 'level', label: 'Nivel' },
    { key: 'description', label: 'Descripción' },
    { key: 'scope', label: 'Alcance' },
    { key: 'isActive', label: 'Activo' },
  ];

  data = signal<Role[]>([]);
  total = signal(0);
  page = signal(1);
  pageSize = signal(10);
  isLoading = signal(false);

  showModal = signal(false);
  selectedRole = signal<Role | null>(null);
  roleToDelete = signal<Role | null>(null);
  isDeleting = signal(false);

  canRead = this.userService.hasPermission('roles', 'R');
  canCreate = this.userService.hasPermission('roles', 'C');
  canUpdate = this.userService.hasPermission('roles', 'U');
  canDelete = this.userService.hasPermission('roles', 'D');
  canReadPermissions = this.userService.hasPermission('permissions', 'R');

  permissionsRole = signal<Role | null>(null);

  activeCompanyId = computed(() => this.companyService.activeCompany()?.id ?? null);
  canCreateInCompany = computed(() => this.canCreate() && this.activeCompanyId() !== null);

  constructor() {
    toObservable(this.activeCompanyId)
      .pipe(
        filter((id) => id !== null),
        distinctUntilChanged(),
        tap(() => this.resetViewState()),
        switchMap(() => this.fetchRoles(this.page(), this.pageSize())),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  private resetViewState(): void {
    this.showModal.set(false);
    this.selectedRole.set(null);
    this.permissionsRole.set(null);
    this.roleToDelete.set(null);
    this.page.set(1);
  }

  private fetchRoles(page: number, limit: number): Observable<unknown> {
    this.isLoading.set(true);

    return this.roleService.getRoles(page, limit).pipe(
      tap((resp) => {
        this.data.set(resp.applications);
        this.total.set(resp.total);
        this.page.set(resp.page ?? page);
        this.pageSize.set(resp.limit ?? limit);
      }),
      catchError(() => EMPTY),
      finalize(() => this.isLoading.set(false)),
    );
  }

  loadRoles(page: number, limit: number): void {
    this.fetchRoles(page, limit).subscribe();
  }

  scopeOf = toRoleScope;

  onPageChange(event: PageEvent): void {
    this.loadRoles(event.page, event.pageSize);
  }

  newRole(): void {
    if (!this.canCreateInCompany()) return;
    this.selectedRole.set(null);
    this.showModal.set(true);
  }

  readonly nonEditableReason = 'Este rol no se puede modificar ni eliminar';

  canEditRow(role: Role): boolean {
    return this.canUpdate() && role.editable;
  }

  canDeleteRow(role: Role): boolean {
    return this.canDelete() && role.editable;
  }

  rowActionTitle(role: Role): string {
    return role.editable ? '' : this.nonEditableReason;
  }

  editRole(role: Role): void {
    if (!this.canEditRow(role)) return;
    this.selectedRole.set(role);
    this.showModal.set(true);
  }

  openPermissions(role: Role): void {
    if (!this.canReadPermissions()) return;
    this.permissionsRole.set(role);
  }

  closePermissions(): void {
    this.permissionsRole.set(null);
  }

  onCancel(): void {
    this.showModal.set(false);
    this.selectedRole.set(null);
  }

  onSavedCreate(body: RoleCreateRequest): void {
    this.isLoading.set(true);

    this.roleService
      .createRole(body)
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe(() => {
        this.showModal.set(false);
        this.selectedRole.set(null);
        this.loadRoles(this.page(), this.pageSize());
      });
  }

  onSavedUpdate(body: RoleUpdateRequest): void {
    const selected = this.selectedRole();
    if (!selected) return;

    this.isLoading.set(true);

    this.roleService
      .updateRole(selected.id, body)
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe(() => {
        this.showModal.set(false);
        this.selectedRole.set(null);
        this.loadRoles(this.page(), this.pageSize());
      });
  }

  deleteRole(role: Role): void {
    if (!this.canDeleteRow(role)) return;
    this.roleToDelete.set(role);
  }

  onDeleteConfirmed(): void {
    const role = this.roleToDelete();
    if (!role) return;

    this.isDeleting.set(true);

    this.roleService
      .deleteRole(role.id)
      .pipe(finalize(() => this.isDeleting.set(false)))
      .subscribe(() => {
        this.roleToDelete.set(null);
        this.mainService.successModal('Rol eliminado correctamente');
        this.loadRoles(this.page(), this.pageSize());
      });
  }


  onDeleteCancelled(): void {
    this.roleToDelete.set(null);
  }
}
