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
    modifierGroups: [
      {
        id: 4,
        name: 'Adiciones',
        minSelection: 0,
        maxSelection: 3,
        isRequired: false,
        isActive: true,
        options: [{ id: 8, productId: 301, productName: 'Queso extra', price: 2500, isActive: true }],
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
    return fixture.nativeElement as HTMLElement;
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

  it('renderiza los ítems sin acciones de validación de selección', () => {
    const element = render({ menu_item: ['R'] });
    expect(element.textContent).not.toContain('Validar selección');
  });

  it('muestra los grupos y opciones del ítem al expandir la fila', () => {
    const element = render({ menu_item: ['R'] });
    (element.querySelector('.expand-toggle') as HTMLElement).click();
    fixture.detectChanges();
    const text = element.textContent ?? '';
    expect(text).toContain('Adiciones');
    expect(text).toContain('Queso extra');
    expect(text).toContain('2500.00');
    expect(text).not.toContain('Agregar grupo');
  });

  it('muestra agregar grupo y opción solo con menu_item_modifier C', () => {
    const element = render({ menu_item: ['R'], menu_item_modifier: ['C'] });
    (element.querySelector('.expand-toggle') as HTMLElement).click();
    fixture.detectChanges();
    expect(element.textContent).toContain('Agregar grupo');
    expect(element.textContent).toContain('Agregar opción');
    expect(element.querySelector('[title="Editar"]')).toBeNull();
    expect(element.querySelector('[title="Eliminar"]')).toBeNull();
    expect(element.querySelector('[title="Quitar"]')).toBeNull();
  });
});
