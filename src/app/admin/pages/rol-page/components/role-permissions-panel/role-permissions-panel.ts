import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, concat, EMPTY, finalize, Observable, of, toArray } from 'rxjs';

import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { SpinnerCustom } from '../../../../../shared/components/spinner-custom/spinner-custom';
import { ModalCustom } from '../../../../../shared/components/modal-custom/modal-custom';
import { TableCustom } from '../../../../../shared/components/table-custom/table-custom';
import { TableCellDef } from '../../../../../shared/components/table-custom/table-cell-def.directive';
import { getModuleLabel } from '../../../../utils/get-module-label.util';
import { getCompanyLabel } from '../../../../utils/get-company-label.util';
import { getApplicationLabel } from '../../../../utils/get-application-label.util';
import { MainService } from '../../../../../shared/services/main-service';
import { getErrorMessage } from '../../../../../shared/utils/http-error.utils';
import { ModuleCatalog } from '../../../../interfaces/module-catalog.interface';
import { PermissionChangeSet } from '../../../../interfaces/permission-change-set.interface';
import { Role } from '../../../../interfaces/role.interface';
import { RolePermission } from '../../../../interfaces/role-permission.interface';
import { ModuleCatalogService } from '../../../../services/module-catalog-service';
import { RolePermissionService } from '../../../../services/role-permission-service';
import { UserService } from '../../../../services/user-service';
import { RolePermissionAssigner } from '../role-permission-assigner/role-permission-assigner';

@Component({
  selector: 'app-role-permissions-panel',
  imports: [ButtonCustom, SpinnerCustom, ModalCustom, TableCustom, TableCellDef, RolePermissionAssigner],
  templateUrl: './role-permissions-panel.html',
  styleUrl: './role-permissions-panel.scss',
})
export class RolePermissionsPanel {
  private rolePermissionService = inject(RolePermissionService);
  private catalogService = inject(ModuleCatalogService);
  private userService = inject(UserService);
  private mainService = inject(MainService);

  role = input.required<Role>();

  columns = [
    { key: 'moduleId', label: 'Módulo' },
    { key: 'application', label: 'Aplicación' },
    { key: 'companyId', label: 'Empresa' },
    { key: 'permissionType', label: 'Tipo' },
    { key: 'description', label: 'Descripción' },
  ];

  getModuleLabel = getModuleLabel;
  getCompanyLabel = getCompanyLabel;

  permissions = signal<RolePermission[]>([]);
  catalog = signal<ModuleCatalog | null>(null);
  mode = signal<'list' | 'assign'>('list');
  isLoading = signal(false);
  isSaving = signal(false);
  toDelete = signal<RolePermission | null>(null);

  canRead = this.userService.hasPermission('permissions', 'R');
  canCreate = this.userService.hasPermission('permissions', 'C');
  canDelete = this.userService.hasPermission('permissions', 'D');

  canAssign = computed(() => this.canCreate() && this.role().editable);

  hasRowActions = computed(() =>
    this.permissions().some((permission) => this.canDeleteRow(permission)),
  );

  constructor() {
    toObservable(this.role)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.mode.set('list');
        this.loadPermissions();
      });

    this.catalogService
      .load()
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(),
      )
      .subscribe((catalog) => this.catalog.set(catalog));
  }

  canDeleteRow(permission: RolePermission): boolean {
    return this.canDelete() && this.role().editable && !permission.isSystem;
  }

  getApplication(permission: RolePermission): string {
    const catalog = this.catalog();
    if (!catalog) return '--';
    return getApplicationLabel(permission.moduleId, catalog.modules, catalog.applications);
  }

  loadPermissions(): void {
    this.isLoading.set(true);

    this.rolePermissionService
      .getPermissions(this.role().id)
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((permissions) => this.permissions.set(permissions));
  }

  startAssign(): void {
    if (!this.canAssign()) return;
    this.mode.set('assign');
  }

  cancelAssign(): void {
    this.mode.set('list');
  }

  onAssigned(changeSet: PermissionChangeSet): void {
    const roleId = this.role().id;
    this.isSaving.set(true);

    concat(
      ...changeSet.toDelete.map((id) => this.rolePermissionService.delete(roleId, id)),
      ...changeSet.toCreate.map((body) => this.rolePermissionService.create(roleId, body)),
    )
      .pipe(
        toArray(),
        catchError(() => {
          this.loadPermissions();
          return EMPTY;
        }),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe(() => {
        this.mode.set('list');
        this.loadPermissions();
        this.mainService.successModal('Permisos asignados correctamente');
      });
  }

  deletePermission(permission: RolePermission): void {
    if (!this.canDeleteRow(permission)) return;
    this.toDelete.set(permission);
  }

  onDeleteConfirmed(): void {
    const permission = this.toDelete();
    if (!permission) return;

    this.mutate(
      this.rolePermissionService.delete(this.role().id, permission.id),
      'No se pudo eliminar el permiso',
      () => {
        this.toDelete.set(null);
        this.mainService.successModal('Permiso eliminado correctamente');
      },
    );
  }

  onDeleteCancelled(): void {
    this.toDelete.set(null);
  }

  private mutate(request$: Observable<unknown>, fallback: string, onSuccess: () => void): void {
    this.isSaving.set(true);

    request$
      .pipe(
        catchError((err: HttpErrorResponse) => {
          this.mainService.errorModal(getErrorMessage(err, fallback));
          return EMPTY;
        }),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe(() => {
        onSuccess();
        this.loadPermissions();
      });
  }
}
