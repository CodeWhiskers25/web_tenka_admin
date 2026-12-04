import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import * as fc from 'fast-check';

import { CategoryService } from './category-service';
import { ProductService } from './product-service';
import { MenuService } from './menu-service';
import { CreateCategoryBody } from '../interfaces/create-category-body.interface';
import { CreateProductBody } from '../interfaces/create-product-body.interface';

describe('Cuerpos de petición de catálogo', () => {
  const numRuns = 100;
  let httpMock: HttpTestingController;
  let categoryService: CategoryService;
  let productService: ProductService;
  let menuService: MenuService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    categoryService = TestBed.inject(CategoryService);
    productService = TestBed.inject(ProductService);
    menuService = TestBed.inject(MenuService);
  });

  afterEach(() => httpMock.verify());

  const withOptionalAppliesToBranches = <T extends object>(base: fc.Arbitrary<T>) =>
    fc
      .tuple(base, fc.boolean(), fc.anything())
      .map(([source, include, value]) => (include ? { ...source, appliesToBranches: value } : source));

  const flushedBody = (method: string, urlPart: string): Record<string, unknown> => {
    const req = httpMock.expectOne((r) => r.method === method && r.url.includes(urlPart));
    const body = req.request.body as Record<string, unknown>;
    req.flush({});
    return body;
  };

  const categorySource = fc.record({ name: fc.string(), description: fc.string(), isActive: fc.boolean() });
  const productSource = fc.record({ name: fc.string(), code: fc.string(), isActive: fc.boolean() });
  const menuSource = fc.record({ name: fc.string(), isActive: fc.boolean() });

  it('Feature: catalog-clone-to-branches, Property 3: los cuerpos de petición no propagan appliesToBranches (categoría)', () => {
    fc.assert(
      fc.property(withOptionalAppliesToBranches(categorySource), (source) => {
        categoryService.createCategory(1, source as CreateCategoryBody).subscribe();
        const created = flushedBody('POST', '/category/1');
        categoryService.updateCategory(1, 2, source).subscribe();
        const updated = flushedBody('PUT', '/category/1/2');
        return !('appliesToBranches' in created) && !('appliesToBranches' in updated);
      }),
      { numRuns },
    );
  });

  it('Feature: catalog-clone-to-branches, Property 3: los cuerpos de petición no propagan appliesToBranches (producto)', () => {
    fc.assert(
      fc.property(withOptionalAppliesToBranches(productSource), (source) => {
        productService.createProduct(1, source as unknown as CreateProductBody).subscribe();
        const created = flushedBody('POST', '/product/1');
        productService.updateProduct(1, 2, source).subscribe();
        const updated = flushedBody('PUT', '/product/1/2');
        return !('appliesToBranches' in created) && !('appliesToBranches' in updated);
      }),
      { numRuns },
    );
  });

  it('Feature: catalog-clone-to-branches, Property 3: los cuerpos de petición no propagan appliesToBranches (menú)', () => {
    fc.assert(
      fc.property(withOptionalAppliesToBranches(menuSource), (source) => {
        menuService.createMenu(1, source.name).subscribe();
        const created = flushedBody('POST', '/menu/1');
        menuService.updateMenu(1, 2, source).subscribe();
        const updated = flushedBody('PUT', '/menu/1/2');
        return !('appliesToBranches' in created) && !('appliesToBranches' in updated);
      }),
      { numRuns },
    );
  });
});
