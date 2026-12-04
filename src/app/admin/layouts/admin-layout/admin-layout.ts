import { Component, computed, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { UserService } from '../../services/user-service';
import { NavBar } from '../../components/nav-bar/nav-bar';
import { SideBar } from "../../components/side-bar/side-bar";
import { CompanyService } from '../../services/company-service';
import { SpinnerCustom } from '../../../shared/components/spinner-custom/spinner-custom';

@Component({
  selector: 'app-admin-layout',
  imports: [SideBar, NavBar, RouterOutlet, SpinnerCustom],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss'
})
export class AdminLayout {
  private userService = inject(UserService);
  private companyService = inject(CompanyService);

  isLoading = computed(() => this.userService.isLoadingPermissions());

  private userCompanyLoaded = false;

  constructor() {
    this.userService.ensureProfileLoaded();

    effect(() => {
      const user = this.userService.profile();

      if (!user || this.userCompanyLoaded) return;

      const companyId = user.companyId;

      if (companyId == null) return;
      this.userCompanyLoaded = true;
      this.companyService.loadUserCompany(companyId);
    });
  }
}
