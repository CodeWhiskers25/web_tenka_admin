import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import * as fc from 'fast-check';

import { CategoryService } from './category-service';
import { ProductService } from './product-service';
import { MenuService } from './menu-service';
import { MenuCategoryService } from './menu-category-service';
import { MenuItemService } from './menu-item-service';
import { CreateMenuItemBody } from '../interfaces/create-menu-item-body.interface';
import { CreateCategoryBody } from '../interfaces/create-category-body.interface';
import { CreateProductBody } from '../interfaces/create-product-body.interface';
import { AddComponentBody } from '../interfaces/add-component-body.interface';

type InvalidCompanyId = null | undefined | string;
type GuardedCall = (companyId: InvalidCompanyId) => Observable<unknown>;

describe('Guarda de companyId en servicios de catálogo', () => {
  const numRuns = 100;
  let httpMock: HttpTestingController;
  let calls: Record<string, GuardedCall>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    const category = TestBed.inject(CategoryService);
    const product = TestBed.inject(ProductService);
    const menu = TestBed.inject(MenuService);
    const menuCategory = TestBed.inject(MenuCategoryService);
    const menuItem = TestBed.inject(MenuItemService);
    const file = new File(['x'], 'x.png');

    calls = {
      'CategoryService.getCategories': (id) => category.getCategories(id as null),
      'CategoryService.createCategory': (id) => category.createCategory(id as null, {} as CreateCategoryBody),
      'CategoryService.updateCategory': (id) => category.updateCategory(id as null, 1, {}),
      'CategoryService.deleteCategory': (id) => category.deleteCategory(id as null, 1),
      'CategoryService.uploadCategoryFile': (id) => category.uploadCategoryFile(id as null, 1, file),
      'CategoryService.getCategoryFileUrl': (id) => category.getCategoryFileUrl(id as null, 1),
      'CategoryService.cloneCategory': (id) => category.cloneCategory(id as null, 1, 2),
      'ProductService.getProducts': (id) => product.getProducts(id as null),
      'ProductService.createProduct': (id) => product.createProduct(id as null, {} as CreateProductBody),
      'ProductService.updateProduct': (id) => product.updateProduct(id as null, 1, {}),
      'ProductService.deleteProduct': (id) => product.deleteProduct(id as null, 1),
      'ProductService.addComponent': (id) => product.addComponent(id as null, {} as AddComponentBody),
      'ProductService.uploadProductFile': (id) => product.uploadProductFile(id as null, 1, file),
      'ProductService.getProductFileUrl': (id) => product.getProductFileUrl(id as null, 1),
      'ProductService.cloneProduct': (id) => product.cloneProduct(id as null, 1, 2),
      'MenuService.getMenus': (id) => menu.getMenus(id as null),
      'MenuService.createMenu': (id) => menu.createMenu(id as null, 'menú'),
      'MenuService.updateMenu': (id) => menu.updateMenu(id as null, 1, {}),
      'MenuService.deleteMenu': (id) => menu.deleteMenu(id as null, 1),
      'MenuService.cloneMenu': (id) => menu.cloneMenu(id as null, 1, 2),
      'MenuCategoryService.getMenuCategories': (id) => menuCategory.getMenuCategories(id as null, 1),
      'MenuCategoryService.createMenuCategory': (id) => menuCategory.createMenuCategory(id as null, 1, 'x'),
      'MenuCategoryService.updateMenuCategory': (id) => menuCategory.updateMenuCategory(id as null, 1, 2, {}),
      'MenuCategoryService.deleteMenuCategory': (id) => menuCategory.deleteMenuCategory(id as null, 1, 2),
      'MenuItemService.getMenuItems': (id) => menuItem.getMenuItems(id as null, 1),
      'MenuItemService.createMenuItem': (id) => menuItem.createMenuItem(id as null, 1, 2, {} as CreateMenuItemBody),
      'MenuItemService.updateMenuItem': (id) => menuItem.updateMenuItem(id as null, 1, 2, 3, {}),
      'MenuItemService.deleteMenuItem': (id) => menuItem.deleteMenuItem(id as null, 1, 2, 3),
    };
  });

  afterEach(() => httpMock.verify());

  const invalidCompanyId = fc.constantFrom<InvalidCompanyId>(null, undefined, '');

  it('Feature: catalog-clone-to-branches, Property 2: con companyId nulo, indefinido o vacío el Observable falla y no se emite ninguna petición HTTP', () => {
    const property = fc.property(fc.constantFrom(...Object.keys(calls)), invalidCompanyId, (methodName, companyId) => {
      let failed = false;
      let emitted = false;
      calls[methodName](companyId).subscribe({
        next: () => (emitted = true),
        error: () => (failed = true),
      });
      httpMock.expectNone(() => true);
      return failed && !emitted;
    });

    expect(() => fc.assert(property, { numRuns })).not.toThrow();
  });
});
