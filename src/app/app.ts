import { Component, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { MainService } from './shared/services/main-service';
import { ModalCustom } from './shared/components/modal-custom/modal-custom';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ModalCustom],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private mainService = inject(MainService);
  router = inject(Router)
  protected title = 'tenka-admin';

  modal = computed(() => this.mainService.modal());

  textCloseButton = computed(() => {
    if(this.mainService.modal().isPasswordChange){
      return 'Continuar';
    }
    return "Cerrar";
  });

  onClickCloseModal(): void {
    if(this.modal().isPasswordChange){
      this.onClickChangeModal();
      return;
    }

    if(this.modal().isLogOut) {
      this.onCLickLogout();
      return;
    }

    this.clearModal();
  }

  private clearModal() {
    this.mainService.clearModal();
  }

  onClickChangeModal(): void {
    this.router.navigateByUrl('/auth/change');
    this.clearModal();
  }

  onCLickLogout(): void {
    this.router.navigateByUrl('/auth/login');
    this.clearModal();
  }
}
