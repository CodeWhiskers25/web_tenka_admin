import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { CatalogCloneService } from '../../services/catalog-clone-service';
import { CloneResult } from '../../interfaces/clone-result.interface';
import { describeCloneResult } from '../../utils/describe-clone-result.util';
import { CLONE_RESULT_NOTICE_TEXTS } from '../../constants/clone-result-notice-texts.constant';

@Component({
  selector: 'app-clone-result-notice',
  imports: [ModalCustom, AlertCustom],
  templateUrl: './clone-result-notice.html',
  styleUrl: './clone-result-notice.scss'
})
export class CloneResultNotice {
  private cloneService = inject(CatalogCloneService);
  private destroyRef = inject(DestroyRef);

  result = input.required<CloneResult>();
  canUpdate = input.required<boolean>();
  showImageNotice = input<boolean>(false);
  dismissed = output<void>();

  readonly texts = CLONE_RESULT_NOTICE_TEXTS;

  isActivating = signal(false);
  isActivated = signal(false);
  activationFailed = signal(false);

  description = computed(() => describeCloneResult(this.result(), this.canUpdate()));
  canActivate = computed(() => this.description().showActivate && !this.isActivated());

  activate(): void {
    if (this.isActivating() || this.isActivated()) {
      return;
    }
    const { kind, targetCompanyId, copy } = this.result();
    this.isActivating.set(true);
    this.activationFailed.set(false);
    this.cloneService
      .activate(kind, targetCompanyId, copy.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActivating.set(false);
          this.isActivated.set(true);
        },
        error: () => {
          this.isActivating.set(false);
          this.activationFailed.set(true);
        },
      });
  }
}
