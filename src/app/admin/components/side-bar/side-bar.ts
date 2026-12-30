import { Component, computed, effect, inject, untracked } from '@angular/core';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { Router } from '@angular/router';
import MenuI from './modules/interfaces/menu.interface';
import { ItemMenu } from './components/item-menu/item-menu';
import { UserService } from '../../services/user-service';
import { AuthService } from '../../../auth/services/auth-service';
import { MainService } from '../../../shared/services/main-service';
import { SideBarStateService } from './services/side-bar-state-service';

@Component({
  selector: 'app-side-bar',
  imports: [ButtonCustom, ItemMenu],
  templateUrl: './side-bar.html',
  styleUrl: './side-bar.scss'
})
export class SideBar {

  private router = inject(Router);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private mainService = inject(MainService);
  sideBarState = inject(SideBarStateService);

  #allMenus: MenuI[] = [
    {
      id: "company",
      title: "Sucursales",
      route: "/admin/branch", 
      menus: []
    },
    {
      id: "auths",
      title: "Usuario",
      icon: "icon-user",
      menus: [
        {
          id: "admin_auth",
          title: "Usuario",
          route: "/admin/auth",
          menus: []
        },
        {
          id: "employee",
          title: "Usuarios",
          route: "/admin/user",
          menus: []
        },
        {
          id: "roles",
          title: "Roles",
          route: "/admin/rol",
          menus: []
        }
      ]
    },
    {
      id: "admin_application",
      title: "Application",
      icon: "icon-application",
      route: "/admin/application",
      menus: []
    },
    {
      id: "product_module",
      title: "Producto",
      icon: "icon-product",
      menus: [
        {
          id: "menu",
          title: "Menú",
          route: "/admin/menu",
          menus: []
        },
        {
          id: "category",
          title: "Categorías",
          route: "/admin/category",
          menus: []
        },
        {
          id: "product",
          title: "Productos",
          route: "/admin/product",
          menus: []
        },
        {
          id: "inventory",
          title: "Inventario",
          route: "/admin/inventory",
          menus: []
        },
      ]
    },
    {
      id: "purchase_order_module",
      title: "Orden de compra",
      icon: "icon-payment-method",
      menus: [
        {
          id: "payment_method",
          title: "Métodos de pago",
          route: "/admin/payment-method",
          menus: []
        },
        {
          id: "order",
          title: "Órdenes",
          route: "/admin/order",
          menus: []
        },
      ]
    },
  ];

  menus = computed<MenuI[]>(() => {
    const permissions = this.userService.permissions();
    const allowedIds = new Set(permissions.map(p => p.module));

    return this.#allMenus.reduce<MenuI[]>((acc, menu) => {
      if (menu.menus.length > 0) {
        const filteredChildren = menu.menus.filter(sub => allowedIds.has(sub.id));
        if (filteredChildren.length > 0) {
          acc.push({ ...menu, menus: filteredChildren });
        }
      } else if (allowedIds.has(menu.id)) {
        acc.push(menu);
      }
      return acc;
    }, []);
  });

  private parentIds = computed(() => this.menus().filter(menu => menu.menus.length > 0).map(menu => menu.id));

  private activeParentId = computed(() => {
    const activeId = this.mainService.idMenu();
    return this.menus().find(menu => menu.menus.some(sub => sub.id === activeId))?.id ?? null;
  });

  constructor() {
    effect(() => {
      const ids = this.parentIds();
      const activeParentId = this.sideBarState.singleOpen() ? this.activeParentId() : null;
      untracked(() => this.sideBarState.reset(ids, activeParentId));
    });
  }

  onToggleSingleOpen(): void {
    this.sideBarState.setSingleOpen(!this.sideBarState.singleOpen(), this.parentIds(), this.activeParentId());
  }

  canReadSettings = this.userService.hasPermission('company-settings', 'R');

  onOpenSettings(): void {
    this.router.navigateByUrl('/admin/company-settings');
  }

  onLogout() {
    this.authService.clearToken();
    this.router.navigateByUrl('/auth/login');
  }
}
