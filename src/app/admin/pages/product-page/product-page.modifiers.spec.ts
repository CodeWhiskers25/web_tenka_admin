import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ProductPage } from './product-page';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { ProductService } from '../../services/product-service';
import { CategoryService } from '../../services/category-service';
import { Product } from '../../interfaces/product.interface';
import { MODIFIERS_CATEGORY_ID } from '../../constants/modifiers-category-id.constant';
describe('ProductPage modificadores', () => {
  let component: ProductPage;
  let fixture: ComponentFixture<ProductPage>;
  let getProducts: jasmine.Spy;
  let createProduct: jasmine.Spy;
  let updateProduct: jasmine.Spy;
  const product = { id: 5, code: 'P5', name: 'Salsa', description: '', unitMeasure: 'kg', isActive: true, category: { id: MODIFIERS_CATEGORY_ID, name: 'Modificadores' }, components: [] } as unknown as Product;
  const fillForm = () => component.form.patchValue({ name: 'A', code: 'B', unitMeasure: 'kg' });
  beforeEach(async () => {
    getProducts = jasmine.createSpy('getProducts').and.returnValue(of({ products: [], total: 0, hasNextPage: false }));
    createProduct = jasmine.createSpy('createProduct').and.returnValue(of(product));
    updateProduct = jasmine.createSpy('updateProduct').and.returnValue(of(product));
    await TestBed.configureTestingModule({
      imports: [ProductPage],
      providers: provideCatalogPageTesting([
        { provide: ProductService, useValue: { getProducts, createProduct, updateProduct } },
        {
          provide: CategoryService,
          useValue: {
            getCategories: () => of({
              categories: [
                { id: MODIFIERS_CATEGORY_ID, name: 'Modificadores', isActive: true },
                { id: 3, name: 'Bebidas', isActive: true },
              ],
            }),
          },
        },
      ]),
    }).compileComponents();
    fixture = TestBed.createComponent(ProductPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  it('envía type según la pestaña', () => {
    for (const type of ['product', 'component', 'modifier']) {
      component.onFilterType(type);
      expect(getProducts.calls.mostRecent().args[8]).toBe(type);
    }
  });
  it('el selector de componentes pide excludeModifiers sin type', () => {
    component.loadAllProducts(1);
    const args = getProducts.calls.mostRecent().args;
    expect(args[8]).toBeUndefined();
    expect(args[9]).toBeTrue();
  });
  it('crear en la pestaña Modificadores envía categoryId 1 con la categoría bloqueada', () => {
    component.onFilterType('modifier');
    component.newProduct();
    fillForm();
    expect(component.form.controls.categoryId.disabled).toBeTrue();
    component.onSubmit();
    expect(createProduct.calls.mostRecent().args[1].categoryId).toBe(String(MODIFIERS_CATEGORY_ID));
  });
  it('fuera de la pestaña Modificadores excluye la categoría 1 de las opciones', () => {
    expect(component.formCategories().map(o => o.value)).toEqual([3]);
    component.onFilterType('modifier');
    expect(component.formCategories().map(o => o.value)).toEqual([MODIFIERS_CATEGORY_ID, 3]);
  });
  it('muestra el mensaje 409 al cambiar de categoría', () => {
    const message = 'El producto es un modificador de un producto del menu y no puede cambiar de categoría';
    updateProduct.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409, error: [{ msg: message }] })));
    component.editProduct(product);
    component.onSubmit();
    expect(component.formError()).toBe(message);
  });
});
