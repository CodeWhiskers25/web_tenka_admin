import { computed, inject, Injectable, Signal } from '@angular/core';
import { FileAccess } from '../../shared/interfaces/file-access.interface';
import { ResourceType } from '../../shared/types/resource-type.type';
import { getFileModule } from '../../shared/utils/get-file-module.util';
import { resolveFileAccess } from '../../shared/utils/resolve-file-access.util';
import { CompanyService } from './company-service';
import { UserService } from './user-service';

@Injectable({
  providedIn: 'root'
})
export class FileAccessService {
  private userService = inject(UserService);
  private companyService = inject(CompanyService);

  access(
    resourceType: ResourceType,
    ownerCompanyId: Signal<number | null>,
    hasImage: Signal<boolean>,
  ): Signal<FileAccess> {
    const module = getFileModule(resourceType);
    const canCreate = this.userService.hasPermission(module, 'C');
    const canUpdate = this.userService.hasPermission(module, 'U');
    const canRead = this.userService.hasPermission(module, 'R');
    const canDelete = this.userService.hasPermission(module, 'D');

    return computed(() => {
      const permissions = { C: canCreate(), U: canUpdate(), R: canRead(), D: canDelete() };
      const ownerId = ownerCompanyId();
      if (ownerId === null) {
        return { canRead: permissions.R, canUpload: false, canDelete: false };
      }
      return resolveFileAccess({
        permissions,
        activeCompanyId: this.companyService.activeCompany()?.id ?? null,
        ownerCompanyId: ownerId,
        hasImage: hasImage(),
      });
    });
  }
}
