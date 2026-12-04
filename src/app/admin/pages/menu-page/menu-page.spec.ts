import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { MenuPage } from './menu-page';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { MenuService } from '../../services/menu-service';
import { UserService } from '../../services/user-service';
import { BranchCountService } from '../../services/branch-count-service';
import { Menu } from '../../interfaces/menu.interface';

const menus = [
  { id: 1, name: 'Original', isActive: true, clonedFromId: null },
  { id: 2, name: 'Copia', isActive: true, clonedFromId: 4 },
] as unknown as Menu[];

describe('MenuPage', () => {
  let component: MenuPage;
  let fixture: ComponentFixture<MenuPage>;

  const render = (grants: Record<string, string[]>, branchCount: number) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    TestBed.inject(BranchCountService).branchCount.set(branchCount);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuPage],
      providers: provideCatalogPageTesting([
        {
          provide: MenuService,
          useValue: { getMenus: () => of({ menus, total: menus.length }) },
        },
      ]),
    }).compileComponents();

    fixture = TestBed.createComponent(MenuPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('no renderiza crear ni editar sin permisos C ni U', () => {
    const element = render({ menu: ['R'] }, 1);
    expect(element.textContent).not.toContain('Nuevo Menú');
    expect(element.querySelector('.icon-edit')).toBeNull();
  });

  it('renderiza crear y editar con permisos C y U', () => {
    const element = render({ menu: ['C', 'U'] }, 1);
    expect(element.textContent).toContain('Nuevo Menú');
    expect(element.querySelector('.icon-edit')).not.toBeNull();
  });

  it('renderiza Enviar a sucursal con menu_clone C y al menos una sucursal', () => {
    const element = render({ menu_clone: ['C'] }, 1);
    expect(element.textContent).toContain('Enviar a sucursal');
  });

  it('no renderiza Enviar a sucursal sin sucursales', () => {
    const element = render({ menu_clone: ['C'] }, 0);
    expect(element.textContent).not.toContain('Enviar a sucursal');
  });

  it('no renderiza Enviar a sucursal con solo permisos de menu', () => {
    const element = render({ menu: ['C', 'U'] }, 2);
    expect(element.textContent).not.toContain('Enviar a sucursal');
  });

  it('renderiza Clonado solo en filas con clonedFromId', () => {
    const element = render({ menu: ['R'] }, 0);
    expect(element.textContent?.match(/Clonado/g)?.length).toBe(1);
  });
});
