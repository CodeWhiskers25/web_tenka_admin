import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { ChipCustom } from '../../../../../shared/components/chip-custom/chip-custom';
import { SpinnerCustom } from '../../../../../shared/components/spinner-custom/spinner-custom';
import { getErrorMessage } from '../../../../../shared/utils/http-error.utils';
import { PERMISSION_TYPE_OPTIONS } from '../../../../constants/permission-type-options.constant';
import { ModuleCatalog } from '../../../../interfaces/module-catalog.interface';
import { PermissionChangeSet } from '../../../../interfaces/permission-change-set.interface';
import { Role } from '../../../../interfaces/role.interface';
import { RolePermission } from '../../../../interfaces/role-permission.interface';
import { ModuleCatalogService } from '../../../../services/module-catalog-service';
import { PermissionType } from '../../../../type/permission-type.type';
import { buildDefaultPermissionDescription } from '../../../../utils/build-default-permission-description.util';
import { buildPermissionKey } from '../../../../utils/build-permission-key.util';
import { diffPermissionGrants } from '../../../../utils/diff-permission-grants.util';
import { formatGrantSummary } from '../../../../utils/format-grant-summary.util';
import { groupModulesByApplication } from '../../../../utils/group-modules-by-application.util';
import { getAllowedPermissionTypes } from '../../../../utils/get-allowed-permission-types.util';
import { toggleGrant } from '../../../../utils/toggle-grant.util';

const CATALOG_ERROR_FALLBACK = 'No se pudo cargar el catálogo de módulos.';

@Component({
  selector: 'app-role-permission-assigner',
  imports: [ButtonCustom, ChipCustom, SpinnerCustom],
  templateUrl: './role-permission-assigner.html',
  styleUrl: './role-permission-assigner.scss',
})
export class RolePermissionAssigner {
  private catalogService = inject(ModuleCatalogService);
  private destroyRef = inject(DestroyRef);

  role = input.required<Role>();
  permissions = input.required<RolePermission[]>();
  isSaving = input<boolean>(false);

  assigned = output<PermissionChangeSet>();
  cancelled = output<void>();

  typeOptionsFor(module: { name: string }) {
    const allowed = getAllowedPermissionTypes(module.name);
    return PERMISSION_TYPE_OPTIONS.filter((option) => allowed.includes(option.value));
  }

  catalog = signal<ModuleCatalog | null>(null);
  isLoadingCatalog = signal(true);
  catalogError = signal<string | null>(null);
  selected = signal<ReadonlySet<string>>(new Set());
  expandedModuleId = signal<number | null>(null);

  private initialized = false;

  catalogFailed = computed(() => this.catalogError() !== null);

  systemKeys = computed<ReadonlySet<string>>(
    () =>
      new Set(
        this.permissions()
          .filter((permission) => permission.isSystem)
          .map((permission) => buildPermissionKey(permission.moduleId, permission.permissionType)),
      ),
  );

  groups = computed(() => {
    const catalog = this.catalog();
    return catalog ? groupModulesByApplication(catalog.applications, catalog.modules) : [];
  });

  hasModules = computed(() => (this.catalog()?.modules.length ?? 0) > 0);

  changeSet = computed(() =>
    diffPermissionGrants(this.permissions(), this.selected(), (moduleId, type) =>
      this.describe(moduleId, type),
    ),
  );

  hasChanges = computed(() => {
    const { toCreate, toDelete } = this.changeSet();
    return toCreate.length + toDelete.length > 0;
  });

  canSubmit = computed(
    () => this.hasChanges() && !this.catalogFailed() && !this.isLoadingCatalog() && !this.isSaving(),
  );

  currentSummary = computed(() => {
    const permissions = this.permissions();
    if (permissions.length === 0) return 'Sin permisos asignados';
    const catalog = this.catalog();
    return permissions
      .map((permission) =>
        formatGrantSummary(permission, catalog?.modules ?? [], catalog?.applications ?? []),
      )
      .join(', ');
  });

  constructor() {
    effect(() => {
      const permissions = this.permissions();
      if (this.initialized) return;
      this.initialized = true;
      untracked(() =>
        this.selected.set(
          new Set(
            permissions.map((permission) =>
              buildPermissionKey(permission.moduleId, permission.permissionType),
            ),
          ),
        ),
      );
    });

    this.catalogService
      .load()
      .pipe(
        finalize(() => this.isLoadingCatalog.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (catalog) => this.catalog.set(catalog),
        error: (err: HttpErrorResponse) =>
          this.catalogError.set(getErrorMessage(err, CATALOG_ERROR_FALLBACK)),
      });
  }

  isModuleSelected(module: { id: number; name: string }): boolean {
    return this.typeOptionsFor(module).some((option) => this.isGrantSelected(module.id, option.value));
  }

  isGrantSelected(moduleId: number, type: PermissionType): boolean {
    return this.selected().has(buildPermissionKey(moduleId, type));
  }

  isGrantLocked(moduleId: number, type: PermissionType): boolean {
    return this.systemKeys().has(buildPermissionKey(moduleId, type));
  }

  toggleModule(moduleId: number): void {
    this.expandedModuleId.update((current) => (current === moduleId ? null : moduleId));
  }

  toggleType(moduleId: number, type: PermissionType): void {
    this.selected.update((current) => toggleGrant(current, moduleId, type, this.systemKeys()));
  }

  submit(): void {
    if (!this.canSubmit()) return;
    this.assigned.emit(this.changeSet());
  }

  private describe(moduleId: number, type: PermissionType): string {
    const module = this.catalog()?.modules.find((item) => item.id === moduleId);
    return buildDefaultPermissionDescription(module?.name ?? String(moduleId), type);
  }
}
