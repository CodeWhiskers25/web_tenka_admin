import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ItemsPage } from './items-page';
import { provideCatalogPageTesting } from '../../../../../shared/testing/provide-catalog-page-testing';
import { buildPermissions } from '../../../../../shared/testing/build-permissions';
import { MenuItemService } from '../../../../services/menu-item-service';
import { MenuCategoryService } from '../../../../services/menu-category-service';
import { ProductService } from '../../../../services/product-service';
import { UserService } from '../../../../services/user-service';
import { MenuItem } from '../../../../interfaces/menu-item.interface';

const items: MenuItem[] = [
  {
    id: 10,
    menuCategoryId: 3,
    productId: 5,
    price: 20,
    isActive: true,
    modifiers: [
      {
        assignmentId: 1,
        groupId: 7,
        groupName: 'Salsas',
        minSelection: 0,
        maxSelection: 2,
        isRequired: false,
        options: [{ id: 100, name: 'Picante', extraPrice: 1.5 } as never],
      },
    ],
  },
];

describe('ItemsPage', () => {
  let component: ItemsPage;
  let fixture: ComponentFixture<ItemsPage>;

  const render = (grants: Record<string, string[]>) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLElement>('.expand-toggle')!.click();
    fixture.detectChanges();
    return element;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItemsPage],
      providers: provideCatalogPageTesting([
        { provide: MenuItemService, useValue: { getMenuItems: () => of({ items, total: items.length }) } },
        { provide: MenuCategoryService, useValue: { getMenuCategories: () => of({ categories: [], total: 0 }) } },
        { provide: ProductService, useValue: { getProducts: () => of({ products: [], total: 0 }) } },
      ]),
    }).compileComponents();
    fixture = TestBed.createComponent(ItemsPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra los modificadores del ítem con su precio extra', () => {
    const element = render({ menu_item: ['R'] });
    const groups = element.querySelector('.modifier-groups')!.textContent!;
    expect(groups).toContain('Salsas');
    expect(groups).toContain('Picante');
    expect(groups).toContain('1.50');
  });

  it('oculta la acción de validar selección sin permiso R de modifier_selection', () => {
    const element = render({ menu_item: ['R'] });
    expect(element.textContent).not.toContain('Validar selección');
  });

  it('muestra la acción de validar selección con permiso R de modifier_selection', () => {
    const element = render({ menu_item: ['R'], modifier_selection: ['R'] });
    expect(element.textContent).toContain('Validar selección');
  });
});
