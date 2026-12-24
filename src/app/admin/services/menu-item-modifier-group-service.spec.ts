import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { MenuItemModifierGroupService } from './menu-item-modifier-group-service';
import { environment } from '../../../environments/environment';
import { provideComponentTestDeps } from '../../shared/testing/provide-component-test-deps';

describe('MenuItemModifierGroupService', () => {
  const groups = `${environment.baseUrl}/menu/2/7/category/12/item/21/modifier-group`;
  let service: MenuItemModifierGroupService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideComponentTestDeps() });
    service = TestBed.inject(MenuItemModifierGroupService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('crea un grupo con POST', () => {
    const body = { name: 'Verduras', minSelection: 0, maxSelection: 3 };
    service.addGroup(2, 7, 12, 21, body).subscribe();
    const req = httpMock.expectOne(groups);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ msg: 'ok', id: 3 });
  });

  it('edita un grupo con PUT', () => {
    service.updateGroup(2, 7, 12, 21, 3, { maxSelection: 2 }).subscribe();
    const req = httpMock.expectOne(`${groups}/3`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ maxSelection: 2 });
    req.flush({});
  });

  it('elimina un grupo con DELETE', () => {
    service.removeGroup(2, 7, 12, 21, 3).subscribe();
    const req = httpMock.expectOne(`${groups}/3`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });

  it('agrega una opción con POST', () => {
    const body = { productId: 310, price: 5000 };
    service.addOption(2, 7, 12, 21, 3, body).subscribe();
    const req = httpMock.expectOne(`${groups}/3/option`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ msg: 'ok', id: 8 });
  });

  it('edita una opción con PUT', () => {
    service.updateOption(2, 7, 12, 21, 3, 8, { price: 6000, isActive: false }).subscribe();
    const req = httpMock.expectOne(`${groups}/3/option/8`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ price: 6000, isActive: false });
    req.flush({});
  });

  it('quita una opción con DELETE', () => {
    service.removeOption(2, 7, 12, 21, 3, 8).subscribe();
    const req = httpMock.expectOne(`${groups}/3/option/8`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });

  it('falla sin empresa', () => {
    let failed = false;
    service.addGroup(null, 7, 12, 21, { name: 'x' }).subscribe({ error: () => (failed = true) });
    expect(failed).toBeTrue();
  });
});
