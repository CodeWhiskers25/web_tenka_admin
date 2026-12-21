import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { MainService } from '../../../shared/services/main-service';
import { CATALOG_BASE_MODULE } from '../../constants/catalog-base-module.constant';
import { CLONE_MODIFIERS_NOTICE } from '../../constants/clone-modifiers-notice.constant';
import { CatalogCloneSource } from '../../interfaces/catalog-clone-source.interface';
import { CloneResult } from '../../interfaces/clone-result.interface';
import { CatalogCloneService } from '../../services/catalog-clone-service';
import { UserService } from '../../services/user-service';
import { CatalogKind } from '../../type/catalog-kind.type';
import { shouldShowMissingImageNotice } from '../../utils/should-show-missing-image-notice.util';
import { BranchSelector } from '../branch-selector/branch-selector';
import { CloneResultNotice } from '../clone-result-notice/clone-result-notice';

const CLONE_CREATED_STATUS = 201;
const IMAGE_NOT_FOUND_STATUS = 404;
const IMAGE_FOUND_STATUS = 200;
const STALE_ITEM_MESSAGE = 'El elemento ya no existe o fue modificado. Se actualizó la lista.';

@Component({
  selector: 'app-catalog-clone-panel',
  imports: [BranchSelector, CloneResultNotice],
  templateUrl: './catalog-clone-panel.html',
  styleUrl: './catalog-clone-panel.scss'
})
export class CatalogClonePanel {
  private cloneService = inject(CatalogCloneService);
  private userService = inject(UserService);
  private mainService = inject(MainService);
  private destroyRef = inject(DestroyRef);

  kind = input.required<CatalogKind>();
  companyId = input.required<number>();

  listChanged = output<void>();

  activeItem = signal<CatalogCloneSource | null>(null);
  cloneResult = signal<CloneResult | null>(null);
  showImageNotice = signal(false);
  hasModifiers = signal(false);
  modifiersNotice = CLONE_MODIFIERS_NOTICE;

  selectorItems = computed(() => {
    const item = this.activeItem();
    return item ? [item] : [];
  });

  canUpdate = computed(() => this.userService.hasPermission(CATALOG_BASE_MODULE[this.kind()], 'U')());

  open(item: CatalogCloneSource): void {
    this.activeItem.set({ id: item.id, name: item.name });
    this.hasModifiers.set(this.kind() === 'product' && (item.modifiers?.length ?? 0) > 0);
  }

  closeSelector(): void {
    this.activeItem.set(null);
  }

  onCloned(result: CloneResult): void {
    this.showImageNotice.set(false);
    this.activeItem.set(null);
    this.cloneResult.set(result);
    this.listChanged.emit();
    if (result.kind === 'product') {
      this.checkImage(result);
    }
  }

  onStaleItem(): void {
    this.mainService.errorModal(STALE_ITEM_MESSAGE);
    this.listChanged.emit();
  }

  dismissNotice(): void {
    this.cloneResult.set(null);
    this.showImageNotice.set(false);
  }

  private checkImage(result: CloneResult): void {
    this.cloneService
      .checkProductImage(result.targetCompanyId, result.copy.id)
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((hasImage) => {
        const imageStatus = hasImage === null ? null : hasImage ? IMAGE_FOUND_STATUS : IMAGE_NOT_FOUND_STATUS;
        if (this.cloneResult() === result) {
          this.showImageNotice.set(shouldShowMissingImageNotice(result.kind, CLONE_CREATED_STATUS, imageStatus));
        }
      });
  }
}
