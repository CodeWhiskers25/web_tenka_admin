import { computed, inject, Injectable, Signal } from '@angular/core';
import { UserService } from './user-service';
import { BranchCountService } from './branch-count-service';
import { CatalogKind } from '../type/catalog-kind.type';
import { canShowCloneAction } from '../utils/can-show-clone-action.util';

@Injectable({
  providedIn: 'root'
})
export class CatalogCloneAccessService {
  private userService = inject(UserService);
  private branchCountService = inject(BranchCountService);

  canClone(kind: CatalogKind): Signal<boolean> {
    return computed(() =>
      canShowCloneAction(this.userService.permissions(), kind, this.branchCountService.branchCount()),
    );
  }
}
