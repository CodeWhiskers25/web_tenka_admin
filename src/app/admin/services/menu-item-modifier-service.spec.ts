import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { MenuItemModifierService } from './menu-item-modifier-service';
import { environment } from '../../../environments/environment';
import { provideComponentTestDeps } from '../../shared/testing/provide-component-test-deps';
describe('MenuItemModifierService', () => {
  const base = `${environment.baseUrl}/menu/2/7/category/12/item/21/modifier`;
  let service: MenuItemModifierService;
  let httpMock: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideComponentTestDeps() });
    service = TestBed.inject(MenuItemModifierService);
    httpMock = TestBed.inject(HttpTestingController);
  });
  afterEach(() => httpMock.verify());
  it('agrega un modificador con POST', () => {
    const body = { productId: 301, price: 0.5, minSelection: 0, maxSelection: 2 };
    service.addModifier(2, 7, 12, 21, body).subscribe();
    const req = httpMock.expectOne(base);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });
  it('edita un modificador con PUT', () => {
    service.updateModifier(2, 7, 12, 21, 4, { price: 1, isActive: false }).subscribe();
    const req = httpMock.expectOne(`${base}/4`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ price: 1, isActive: false });
    req.flush({});
  });
  it('quita un modificador con DELETE', () => {
    service.removeModifier(2, 7, 12, 21, 4).subscribe();
    const req = httpMock.expectOne(`${base}/4`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });
  it('falla sin empresa', () => {
    let failed = false;
    service.addModifier(null, 7, 12, 21, { productId: 1, price: 0 }).subscribe({ error: () => (failed = true) });
    expect(failed).toBeTrue();
  });
});
