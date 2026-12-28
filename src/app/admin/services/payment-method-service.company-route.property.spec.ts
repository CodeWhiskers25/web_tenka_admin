import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import * as fc from 'fast-check';

import { environment } from '../../../environments/environment';
import { PaymentMethodService } from './payment-method-service';

type CompanyIdInput = number | null | undefined;
type ServiceCall = (companyId: CompanyIdInput) => Observable<unknown>;

describe('PaymentMethodService: ruta con empresa activa', () => {
  const numRuns = 100;
  const operationNames = [
    'getPaymentMethods',
    'getAllPaymentMethods',
    'getActivePaymentMethods',
    'getPaymentMethod',
    'createPaymentMethod',
    'updatePaymentMethod',
    'setPaymentMethodActive',
    'deletePaymentMethod',
    'clonePaymentMethod',
  ];
  let httpMock: HttpTestingController;
  let calls: Record<string, ServiceCall>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(PaymentMethodService);

    calls = {
      getPaymentMethods: (id) => service.getPaymentMethods(id),
      getAllPaymentMethods: (id) => service.getAllPaymentMethods(id),
      getActivePaymentMethods: (id) => service.getActivePaymentMethods(id),
      getPaymentMethod: (id) => service.getPaymentMethod(id, 1),
      createPaymentMethod: (id) => service.createPaymentMethod(id, { name: 'Efectivo' }),
      updatePaymentMethod: (id) => service.updatePaymentMethod(id, 1, { name: 'Tarjeta' }),
      setPaymentMethodActive: (id) => service.setPaymentMethodActive(id, 1, true),
      deletePaymentMethod: (id) => service.deletePaymentMethod(id, 1),
      clonePaymentMethod: (id) => service.clonePaymentMethod(id, 1, 2),
    };
  });

  afterEach(() => httpMock.verify());

  it('Feature: payment-methods, Property 1: con empresa activa válida la URL inicia con {baseUrl}/payment-method/{companyId}', () => {
    const property = fc.property(fc.constantFrom(...operationNames), fc.integer({ min: 1, max: 1_000_000 }), (name, companyId) => {
      calls[name](companyId).subscribe({ error: () => undefined });
      const requests = httpMock.match(() => true);
      const prefix = `${environment.baseUrl}/payment-method/${companyId}`;
      const allStartWithPrefix = requests.every((request) => request.request.url.startsWith(prefix));
      requests.forEach((request) => request.flush({}));
      return requests.length === 1 && allStartWithPrefix;
    });

    expect(() => fc.assert(property, { numRuns })).not.toThrow();
  });

  it('Feature: payment-methods, Property 1: sin empresa activa válida la operación falla y no emite solicitud HTTP', () => {
    const invalidCompanyId = fc.oneof(
      fc.constantFrom<CompanyIdInput | string>(null, undefined, '', '   '),
      fc.stringMatching(/^[a-zA-Z_-]{1,12}$/),
    );
    const property = fc.property(fc.constantFrom(...operationNames), invalidCompanyId, (name, companyId) => {
      let failed = false;
      let emitted = false;
      calls[name](companyId as CompanyIdInput).subscribe({
        next: () => (emitted = true),
        error: () => (failed = true),
      });
      httpMock.expectNone(() => true);
      return failed && !emitted;
    });

    expect(() => fc.assert(property, { numRuns })).not.toThrow();
  });
});
