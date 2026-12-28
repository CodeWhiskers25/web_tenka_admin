import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import * as fc from 'fast-check';

import { environment } from '../../../environments/environment';
import { CategoryService } from './category-service';
import { ProductService } from './product-service';
import { MenuService } from './menu-service';
import { PaymentMethodService } from './payment-method-service';
import { CatalogKind } from '../type/catalog-kind.type';

describe('Petición de clonado de catálogo', () => {
  const numRuns = 100;
  let httpMock: HttpTestingController;

  type CloneCall = (companyId: number, id: number, targetCompanyId: number) => Observable<unknown>;

  const cloneCalls = (): Record<CatalogKind, CloneCall> => {
    const categoryService = TestBed.inject(CategoryService);
    const productService = TestBed.inject(ProductService);
    const menuService = TestBed.inject(MenuService);
    const paymentMethodService = TestBed.inject(PaymentMethodService);
    return {
      category: (companyId, id, target) => categoryService.cloneCategory(companyId, id, target),
      product: (companyId, id, target) => productService.cloneProduct(companyId, id, target),
      menu: (companyId, id, target) => menuService.cloneMenu(companyId, id, target),
      payment_method: (companyId, id, target) => paymentMethodService.clonePaymentMethod(companyId, id, target),
    };
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('Feature: catalog-clone-to-branches, Property 1: el clonado emite un único POST a /{tipo}/{companyId}/{id}/clone con cuerpo { targetCompanyId } y sin cabeceras manuales', () => {
    const calls = cloneCalls();
    const kinds = fc.constantFrom<CatalogKind>('category', 'product', 'menu');
    const ids = fc.integer({ min: 1, max: 1_000_000 });

    fc.assert(
      fc.property(kinds, ids, ids, ids, fc.jsonValue(), (kind, companyId, id, targetCompanyId, response) => {
        const emitted: unknown[] = [];
        let completed = false;

        calls[kind](companyId, id, targetCompanyId).subscribe({
          next: (value) => emitted.push(value),
          complete: () => (completed = true),
        });

        const req = httpMock.expectOne(`${environment.baseUrl}/${kind}/${companyId}/${id}/clone`);
        const shape = {
          method: req.request.method,
          body: req.request.body,
          headerKeys: req.request.headers.keys(),
        };
        req.flush(response);

        expect(shape).toEqual({ method: 'POST', body: { targetCompanyId }, headerKeys: [] });
        expect(emitted).toEqual([response]);
        expect(completed).toBeTrue();
        httpMock.verify();
      }),
      { numRuns },
    );
  });

  it('Feature: payment-methods, Property 8: la solicitud de clonado lleva solo la sucursal destino y las URLs de category, product y menu no cambian', () => {
    const calls = cloneCalls();
    const urlSegments: Record<CatalogKind, string> = {
      category: 'category',
      product: 'product',
      menu: 'menu',
      payment_method: 'payment-method',
    };
    const kinds = fc.constantFrom<CatalogKind>('category', 'product', 'menu', 'payment_method');
    const ids = fc.integer({ min: 1, max: 1_000_000 });

    fc.assert(
      fc.property(kinds, ids, ids, ids, (kind, companyId, id, targetCompanyId) => {
        calls[kind](companyId, id, targetCompanyId).subscribe();

        const req = httpMock.expectOne(`${environment.baseUrl}/${urlSegments[kind]}/${companyId}/${id}/clone`);
        const shape = { method: req.request.method, body: req.request.body };
        req.flush({});

        expect(shape).toEqual({ method: 'POST', body: { targetCompanyId } });
        httpMock.verify();
      }),
      { numRuns },
    );
  });
});
