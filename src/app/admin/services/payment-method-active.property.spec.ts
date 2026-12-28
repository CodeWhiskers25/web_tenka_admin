import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import * as fc from 'fast-check';
import { environment } from '../../../environments/environment';
import { PaymentMethodService } from './payment-method-service';

describe('PaymentMethodService.setPaymentMethodActive', () => {
  const numRuns = 100;
  let service: PaymentMethodService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PaymentMethodService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('Feature: payment-methods, Property 6: el cambio de estado usa siempre PATCH con el booleano indicado', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        fc.integer({ min: 1, max: 100000 }),
        fc.boolean(),
        (companyId, paymentMethodId, isActive) => {
          service.setPaymentMethodActive(companyId, paymentMethodId, isActive).subscribe();
          const req = httpMock.expectOne(
            `${environment.baseUrl}/payment-method/${companyId}/${paymentMethodId}/active`,
          );
          const method = req.request.method;
          const body = req.request.body;
          req.flush({ message: 'ok' });
          return method === 'PATCH' && JSON.stringify(body) === JSON.stringify({ isActive });
        },
      ),
      { numRuns },
    );
  });
});
