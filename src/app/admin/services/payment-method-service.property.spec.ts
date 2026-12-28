import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import * as fc from 'fast-check';
import { PaymentMethod } from '../interfaces/payment-method.interface';
import { PaymentMethodAllResponse } from '../interfaces/payment-method-all-response.interface';
import { PaymentMethodResponse } from '../interfaces/payment-method-response.interface';
import { PaymentMethodService } from './payment-method-service';

describe('Datos de métodos de pago del servicio', () => {
  const numRuns = 100;
  let httpMock: HttpTestingController;
  let service: PaymentMethodService;

  const paymentMethodArb: fc.Arbitrary<PaymentMethod> = fc.record({
    id: fc.integer({ min: 1, max: 1_000_000 }),
    name: fc.string({ minLength: 1, maxLength: 100 }),
    isGlobal: fc.boolean(),
    isActive: fc.boolean(),
  });
  const paymentMethodsArb = fc.array(paymentMethodArb, { maxLength: 20 });
  const companyIdArb = fc.integer({ min: 1, max: 1_000_000 });

  const respondAndCollect = <T extends object>(
    request: (onValue: (value: T) => void) => void,
    urlMatcher: (url: string) => boolean,
    body: T,
  ): T[] => {
    const received: T[] = [];
    request((value) => received.push(value));
    httpMock.expectOne((req) => urlMatcher(req.url)).flush(body);
    return received;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    service = TestBed.inject(PaymentMethodService);
  });

  afterEach(() => httpMock.verify());

  it('Feature: payment-methods, Property 10: getPaymentMethods devuelve la respuesta paginada del servidor sin alterarla', () => {
    const responseArb: fc.Arbitrary<PaymentMethodResponse> = fc.record({
      total: fc.nat(),
      page: fc.integer({ min: 1, max: 100 }),
      limit: fc.integer({ min: 1, max: 100 }),
      totalPages: fc.nat(),
      hasNextPage: fc.boolean(),
      paymentMethods: paymentMethodsArb,
    });
    fc.assert(
      fc.property(companyIdArb, responseArb, (companyId, response) => {
        const received = respondAndCollect<PaymentMethodResponse>(
          (onValue) => service.getPaymentMethods(companyId, response.page, response.limit).subscribe(onValue),
          (url) => url.endsWith(`/payment-method/${companyId}`),
          structuredClone(response),
        );
        expect(received.length).toBe(1);
        expect(received[0]).toEqual(response);
        expect(received[0].paymentMethods).toEqual(response.paymentMethods);
      }),
      { numRuns },
    );
  });

  it('Feature: payment-methods, Property 10: getAllPaymentMethods devuelve la respuesta sin paginar del servidor sin alterarla', () => {
    const responseArb: fc.Arbitrary<PaymentMethodAllResponse> = fc.record({
      total: fc.nat(),
      paymentMethods: paymentMethodsArb,
    });
    fc.assert(
      fc.property(companyIdArb, responseArb, (companyId, response) => {
        const received = respondAndCollect<PaymentMethodAllResponse>(
          (onValue) => service.getAllPaymentMethods(companyId).subscribe(onValue),
          (url) => url.endsWith(`/payment-method/${companyId}/all`),
          structuredClone(response),
        );
        expect(received.length).toBe(1);
        expect(received[0]).toEqual(response);
        expect(received[0].paymentMethods).toEqual(response.paymentMethods);
      }),
      { numRuns },
    );
  });

  it('Feature: payment-methods, Property 10: getActivePaymentMethods devuelve la respuesta del servidor sin alterarla', () => {
    const responseArb: fc.Arbitrary<PaymentMethodAllResponse> = fc.record({
      total: fc.nat(),
      paymentMethods: paymentMethodsArb,
    });
    fc.assert(
      fc.property(companyIdArb, responseArb, (companyId, response) => {
        const received = respondAndCollect<PaymentMethodAllResponse>(
          (onValue) => service.getActivePaymentMethods(companyId).subscribe(onValue),
          (url) => url.endsWith(`/payment-method/${companyId}/all`),
          structuredClone(response),
        );
        expect(received.length).toBe(1);
        expect(received[0]).toEqual(response);
        expect(received[0].paymentMethods).toEqual(response.paymentMethods);
      }),
      { numRuns },
    );
  });
});
