import { Component, computed, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { UserService } from '../../../../services/user-service';
import { CompanyService } from '../../../../services/company-service';
import { Branch } from '../../../../interfaces/branch.interface';
import { CompanyOption } from '../../../../type/company-option.type';
import { CompanyOptionMapper } from '../../../../mappers/company-option.mapper';
import { FormUtils } from '../../../../../shared/utils/form-utils';

import { AvatarCustom } from '../../../../../shared/components/avatar-custom/avatar-custom';
import { SpinnerCustom } from '../../../../../shared/components/spinner-custom/spinner-custom';
import { AlertCustom } from '../../../../../shared/components/alert-custom/alert-custom';

@Component({
  selector: 'app-profile',
  imports: [AvatarCustom, SpinnerCustom, AlertCustom],
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class Profile {
  private userService = inject(UserService);
  private companyService = inject(CompanyService);
  private destroyRef = inject(DestroyRef);

  protected readonly truncate = FormUtils.truncate;

  isOpen = signal<boolean>(false);
  branches = signal<Branch[]>([]);
  isLoadingBranches = signal<boolean>(false);

  profile = computed(() => this.userService.profile());
  activeCompany = computed(() => this.companyService.activeCompany());
  userCompany = computed(() => this.companyService.userCompany());

  isSelecting = computed(() => this.companyService.isLoadingActiveCompany());
  selectError = computed(() => this.companyService.activeCompanyError());

  options = computed<CompanyOption[]>(() => {
    const main = this.userCompany();
    if (!main) return [];
    const head = CompanyOptionMapper.fromCompany(main);
    const rest = this.branches().map(CompanyOptionMapper.fromBranch);
    return [head, ...rest];
  });

  toggle(): void {
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.loadBranches();
    }
  }

  close(): void {
    this.isOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('app-profile')) {
      this.close();
    }
  }


  onSelect(option: CompanyOption): void {
    const current = this.activeCompany();
    if (option.companyId !== current?.id) {
      this.companyService.selectCompany(option.companyId);
    }
    this.close();
  }

  loadBranches(): void {
    const main = this.userCompany();
    if (!main) return;

    this.isLoadingBranches.set(true);

    this.companyService
      .getBranches(main.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((response) => {
        this.isLoadingBranches.set(false);
        this.branches.set(response.branches);
      });
  }
}
