import { computed, inject, Injectable, signal } from '@angular/core';
import { IModal } from '../modules/interfaces/modal.interface';
import { filter, map, startWith, switchMap } from 'rxjs';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root'
})
export class MainService {

  private router = inject(Router);
  private activateRouter = inject(ActivatedRoute);

  private currentRouteData = this.router.events.pipe(
    filter(event => event instanceof NavigationEnd),
    startWith(null),
    map(() => {
      let route = this.activateRouter;
      while (route.firstChild) {
        route = route.firstChild;
    }
      return route.data;
    })
  );

  private routeMenu = toSignal(
    this.currentRouteData.pipe(
      switchMap(data => data),
      map(data => ({ id: data['id'] as string, title: data['title'] as string }))
    )
  );

  titleMenu = computed(() => this.routeMenu()?.title);
  idMenu = computed(() => this.routeMenu()?.id);

  private _modal = signal<IModal>({
    errorMsg: "",
    isPasswordChange: false,
    isLogOut: false,
    isOpenModal: false,
    alertType: null
  })

  modal = computed(()=> this._modal());

  clearModal(){
    this._modal.update((md) => {
      md.errorMsg = "";
      md.isOpenModal = false;
      md.isLogOut = false;
      md.isPasswordChange = false;
      md.alertType = null;
      return md;
    });
  }

  modalError(modal: IModal) {
    this._modal.update((md) => {
      md.errorMsg = modal.errorMsg;
      md.isPasswordChange = modal.isPasswordChange;
      md.isLogOut = modal.isLogOut;
      md.isOpenModal = modal.isOpenModal;
      md.alertType = modal.alertType;
      return md
    });
  }

  errorModal(msg: string): void {
    this.modalError({ errorMsg: msg, isPasswordChange: false, isLogOut: false, isOpenModal: true, alertType: 'ERROR' });
  }

  successModal(msg: string): void {
    this.modalError({ errorMsg: msg, isPasswordChange: false, isLogOut: false, isOpenModal: true, alertType: 'SUCCESS' });
  }

}
