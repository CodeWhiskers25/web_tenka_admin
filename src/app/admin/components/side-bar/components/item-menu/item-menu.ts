import { Component, computed, inject, input, signal } from '@angular/core';
import MenuI from '../../modules/interfaces/menu.interface';
import { Router } from '@angular/router';
import { MainService } from '../../../../../shared/services/main-service';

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

  icon = computed(()=> this.menuI().icon ?? null);
  title = computed(()=> this.menuI().title);

  open = signal<boolean>(true);

  isEmpty(ref: HTMLDivElement) {
    return ref.children.length;
  }

  isActive = computed(()=> this.menuI().id == this.mainService.idMenu());

  onClickNavigation() {
    this.router.navigateByUrl(this.menuI().route ?? "/admin");
  }

  onClickOpen() {
    this.open.update(value => !value );
  }
}
