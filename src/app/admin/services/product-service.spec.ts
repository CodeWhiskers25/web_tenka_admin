import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ProductService } from './product-service';
import { environment } from '../../../environments/environment';
import { provideComponentTestDeps } from '../../shared/testing/provide-component-test-deps';
describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideComponentTestDeps() });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });
  afterEach(() => httpMock.verify());
  const getRequest = () => httpMock.expectOne(r => r.url === `${environment.baseUrl}/product/2`);
  it('envía type cuando se indica', () => {
    service.getProducts(2, 1, 10, '', '', undefined, false, undefined, 'modifier').subscribe();
    const req = getRequest();
    expect(req.request.params.get('type')).toBe('modifier');
    expect(req.request.params.has('excludeModifiers')).toBeFalse();
    req.flush({});
  });
  it('envía excludeModifiers=true cuando se indica', () => {
    service.getProducts(2, 1, 10, '', '', undefined, false, undefined, undefined, true).subscribe();
    const req = getRequest();
    expect(req.request.params.get('excludeModifiers')).toBe('true');
    expect(req.request.params.has('type')).toBeFalse();
    req.flush({});
  });
  it('no envía excludeModifiers por defecto', () => {
    service.getProducts(2).subscribe();
    const req = getRequest();
    expect(req.request.params.has('excludeModifiers')).toBeFalse();
    req.flush({});
  });
});
