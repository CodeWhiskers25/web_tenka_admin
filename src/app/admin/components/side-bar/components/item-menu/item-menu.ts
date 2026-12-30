import { Component, computed, inject, input } from '@angular/core';
import MenuI from '../../modules/interfaces/menu.interface';
import { Router } from '@angular/router';
import { MainService } from '../../../../../shared/services/main-service';
import { SideBarStateService } from '../../services/side-bar-state-service';

@Component({
  selector: 'app-item-menu',
  imports: [],
  templateUrl: './item-menu.html',
  styleUrl: './item-menu.scss'
})
export class ItemMenu {
  menuI = input.required<MenuI>();
  
  private router = inject(Router);
  private mainService = inject(MainService);
  private sideBarState = inject(SideBarStateService);

  icon = computed(()=> this.menuI().icon ?? null);
  title = computed(()=> this.menuI().title);

  open = computed(()=> this.sideBarState.isOpen(this.menuI().id));

  isEmpty(ref: HTMLDivElement) {
    return ref.children.length;
  }

  isActive = computed(()=> {
    const activeId = this.mainService.idMenu();
    return this.menuI().id == activeId || this.menuI().menus.some(sub => sub.id == activeId);
  });

  onClickNavigation() {
    this.router.navigateByUrl(this.menuI().route ?? "/admin");
  }

  onClickOpen() {
    this.sideBarState.toggle(this.menuI().id);
  }
}
