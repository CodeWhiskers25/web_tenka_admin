import { signal } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { CatalogCloneService } from './catalog-clone-service';
import { CatalogKind } from '../type/catalog-kind.type';
import { Company } from '../interfaces/company.interface';
import { environment } from '../../../environments/environment';
import { provideCompanyContextTesting } from '../../shared/testing/provide-company-context-testing';

describe('CatalogCloneService', () => {
  const targetCompanyId = 12;
  const copyId = 99;
  const imageUrl = `${environment.baseUrl}/file/${targetCompanyId}/product/${copyId}/logo`;
  let service: CatalogCloneService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: provideCompanyContextTesting(signal<Company | null>({ id: 7 } as Company)),
    });
    service = TestBed.inject(CatalogCloneService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  const activationCases: [CatalogKind, string][] = [
    ['category', 'category'],
    ['product', 'product'],
    ['menu', 'menu'],
  ];

  activationCases.forEach(([kind, resource]) => {
    it(`activate de ${kind} envía PUT con { isActive: true } y emite la respuesta`, () => {
      let result: unknown;
      service.activate(kind, targetCompanyId, copyId).subscribe((value) => (result = value));

      const req = httpMock.expectOne(`${environment.baseUrl}/${resource}/${targetCompanyId}/${copyId}`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ isActive: true });
      req.flush({ id: copyId, isActive: true });

      expect(result).toEqual({ id: copyId, isActive: true });
    });
  });

  it('activate de payment_method envía PATCH a /active con { isActive: true }', () => {
    let result: unknown;
    service.activate('payment_method', targetCompanyId, copyId).subscribe((value) => (result = value));

    const req = httpMock.expectOne(`${environment.baseUrl}/payment-method/${targetCompanyId}/${copyId}/active`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ isActive: true });
    req.flush({ msg: 'ok' });

    expect(result).toEqual({ msg: 'ok' });
  });

  it('clone de payment_method envía POST a la ruta de clonado con la sucursal destino', () => {
    let result: unknown;
    service.clone('payment_method', 7, 5, targetCompanyId).subscribe((value) => (result = value));

    const req = httpMock.expectOne(`${environment.baseUrl}/payment-method/7/5/clone`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ targetCompanyId });
    req.flush({ id: copyId, name: 'Efectivo', isActive: true });

    expect(result).toEqual({ id: copyId, name: 'Efectivo', isActive: true });
  });

  it('activate propaga el error cuando la API responde con fallo', () => {
    let status: number | undefined;
    service.activate('product', targetCompanyId, copyId).subscribe({
      error: (err) => (status = err.status),
    });

    httpMock
      .expectOne(`${environment.baseUrl}/product/${targetCompanyId}/${copyId}`)
      .flush({ message: 'fallo' }, { status: 500, statusText: 'Server Error' });

    expect(status).toBe(500);
  });

  it('activate falla por timeout si la API no responde en 30 segundos', fakeAsync(() => {
    let errorName: string | undefined;
    service.activate('menu', targetCompanyId, copyId).subscribe({
      error: (err) => (errorName = err.name),
    });
    httpMock.expectOne(`${environment.baseUrl}/menu/${targetCompanyId}/${copyId}`);

    tick(29999);
    expect(errorName).toBeUndefined();

    tick(1);
    expect(errorName).toBe('TimeoutError');
  }));

  it('checkProductImage emite true cuando la imagen responde 200', () => {
    let result: boolean | null | undefined;
    service.checkProductImage(targetCompanyId, copyId).subscribe((value) => (result = value));

    const req = httpMock.expectOne(imageUrl);
    expect(req.request.method).toBe('GET');
    req.flush({ url: 'https://imagen.test/logo.png' });

    expect(result).toBeTrue();
  });

  it('checkProductImage emite false cuando la imagen responde 404', () => {
    let result: boolean | null | undefined;
    service.checkProductImage(targetCompanyId, copyId).subscribe((value) => (result = value));

    httpMock.expectOne(imageUrl).flush({ message: 'Imagen no encontrada' }, { status: 404, statusText: 'Not Found' });

    expect(result).toBeFalse();
  });

  it('checkProductImage emite null cuando la imagen responde 500', () => {
    let result: boolean | null | undefined;
    service.checkProductImage(targetCompanyId, copyId).subscribe((value) => (result = value));

    httpMock.expectOne(imageUrl).flush({ message: 'error' }, { status: 500, statusText: 'Server Error' });

    expect(result).toBeNull();
  });

  it('checkProductImage emite null si la consulta no responde en 10 segundos', fakeAsync(() => {
    let result: boolean | null | undefined;
    service.checkProductImage(targetCompanyId, copyId).subscribe((value) => (result = value));
    httpMock.expectOne(imageUrl);

    tick(9999);
    expect(result).toBeUndefined();

    tick(1);
    expect(result).toBeNull();
  }));
});
