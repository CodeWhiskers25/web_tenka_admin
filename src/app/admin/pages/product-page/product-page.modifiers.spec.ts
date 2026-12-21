import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ProductPage } from './product-page';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { Category } from '../../interfaces/category.interface';
import { Product } from '../../interfaces/product.interface';
import { CategoryService } from '../../services/category-service';
import { ModifierService } from '../../services/modifier-service';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';

const CATEGORY_CONFLICT_MESSAGE = 'El producto tiene modificadores asignados';

const product = {
  id: 1,
  code: 'P1',
  name: 'Hamburguesa',
  description: '',
  unitMeasure: 'kg',
  isActive: true,
  category: { id: 3, name: 'Comidas' },
  clonedFromId: null,
  components: [],
  modifiers: [
    {
      assignmentId: 11,
      groupId: 1,
      groupName: 'Salsas',
      minSelection: 1,
      maxSelection: 2,
      isRequired: true,
      options: [{ id: 1, productId: 20, name: 'Mayonesa' }],
    },
  ],
} as unknown as Product;

describe('ProductPage modificadores', () => {
  let fixture: ComponentFixture<ProductPage>;
  let component: ProductPage;
  let productService: jasmine.SpyObj<ProductService>;
  let modifierService: jasmine.SpyObj<ModifierService>;

  const element = () => fixture.nativeElement as HTMLElement;

  const render = (grants: Record<string, string[]>) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    productService = jasmine.createSpyObj<ProductService>('ProductService', [
      'getProducts',
      'updateProduct',
      'getProductFileUrl',
    ]);
    productService.getProducts.and.returnValue(of({ products: [product], total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false }));
    modifierService = jasmine.createSpyObj<ModifierService>('ModifierService', ['getProductAssignments', 'getGroups']);
    modifierService.getProductAssignments.and.returnValue(of(product.modifiers));
    modifierService.getGroups.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [ProductPage],
      providers: provideCatalogPageTesting([
        { provide: ProductService, useValue: productService },
        { provide: ModifierService, useValue: modifierService },
        {
          provide: CategoryService,
          useValue: {
            getCategories: () =>
              of({ categories: [{ id: 3, name: 'Comidas', isActive: true, isSystem: false } as Category] }),
          },
        },
      ]),
    }).compileComponents();
    fixture = TestBed.createComponent(ProductPage);
    component = fixture.componentInstance;
  });

  it('muestra el panel de modificadores al editar un producto con permiso R', () => {
    render({ product: ['R', 'U'], product_modifier: ['R'] });
    component.editProduct(product);
    fixture.detectChanges();
    expect(element().querySelector('app-product-modifier-panel')).not.toBeNull();
    expect(modifierService.getProductAssignments).toHaveBeenCalledWith(1, 1);
  });

  it('no muestra el panel al crear un producto', () => {
    render({ product: ['C'], product_modifier: ['R'] });
    component.newProduct();
    fixture.detectChanges();
    expect(element().querySelector('app-product-modifier-panel')).toBeNull();
  });

  it('muestra la vista de modificadores en la fila expandida del listado', () => {
    render({ product: ['R'] });
    expect(element().querySelector('app-modifier-groups-view .modifier-groups')).toBeNull();
    (element().querySelector('.expand-toggle') as HTMLElement).click();
    fixture.detectChanges();
    const view = element().querySelector('app-modifier-groups-view') as HTMLElement;
    expect(view.textContent).toContain('Salsas');
    expect(view.textContent).toContain('Mayonesa');
  });

  it('muestra en el formulario el error 409 al cambiar la categoría', () => {
    productService.updateProduct.and.returnValue(
      throwError(
        () => new HttpErrorResponse({ status: 409, error: [{ msg: CATEGORY_CONFLICT_MESSAGE }] }),
      ),
    );
    render({ product: ['R', 'U'], product_modifier: ['R'] });
    component.editProduct(product);
    component.form.patchValue({ categoryId: '99' });
    component.onSubmit();
    fixture.detectChanges();
    expect(component.formError()).toBe(CATEGORY_CONFLICT_MESSAGE);
    expect(element().textContent).toContain(CATEGORY_CONFLICT_MESSAGE);
    expect(component.showModal()).toBeTrue();
  });
});
