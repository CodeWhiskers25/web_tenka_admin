import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { CompanySettingsService } from './company-settings-service';
import { environment } from '../../../environments/environment';
import { CompanySettings } from '../interfaces/company-settings.interface';
import { CurrencyPayload } from '../interfaces/currency-payload.interface';
import { DeliveryPayload } from '../interfaces/delivery-payload.interface';
import { InvoiceConfigPayload } from '../interfaces/invoice-config-payload.interface';
import { SchedulePayload } from '../interfaces/schedule-payload.interface';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Crea una CompanySettings mínima válida con el companyId indicado. */
function makeSettings(companyId: number): CompanySettings {
  return {
    companyId,
    openingTime: '08:00',
    closingTime: '18:00',
    ownDelivery: true,
    currency: 'COP',
    maxUsers: 10,
    orderStartNumber: 0,
    tableRequired: false,
    taxes: [],
    invoiceConfig: {
      paperSize: 'A4',
      showLogo: true,
      footerText: 'Gracias por su compra',
      showTaxDetails: true,
    },
  };
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('CompanySettingsService', () => {
  let service: CompanySettingsService;
  let httpMock: HttpTestingController;
  const baseUrl = environment.baseUrl;
  const settingsUrl = (id: number) => `${baseUrl}/company-settings/${id}`;
  const scheduleUrl = (id: number) => `${settingsUrl(id)}/schedule`;
  const deliveryUrl = (id: number) => `${settingsUrl(id)}/delivery`;
  const currencyUrl = (id: number) => `${settingsUrl(id)}/currency`;
  const invoiceConfigUrl = (id: number) => `${settingsUrl(id)}/invoice-config`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanySettingsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  // ── Creación ──────────────────────────────────────────────────────────────

  it('debería crearse correctamente', () => {
    expect(service).toBeTruthy();
  });

  // ── getSettings — URL, verbo y header (R6.1) ────────────────────────────────

  it('getSettings() debería llamar a GET /company-settings/{companyId} (R6.1)', () => {
    service.getSettings(5).subscribe();
    const req = httpMock.expectOne(settingsUrl(5));
    expect(req.request.method).toBe('GET');
    req.flush(makeSettings(5));
  });

  it('getSettings() debería construir la URL desde environment.baseUrl (R6.1)', () => {
    service.getSettings(42).subscribe();
    const req = httpMock.expectOne(settingsUrl(42));
    expect(req.request.url).toBe(`${baseUrl}/company-settings/42`);
    req.flush(makeSettings(42));
  });

  it('getSettings() no debería incluir el header X-Skip-Error-Interceptor (R6.1)', () => {
    service.getSettings(5).subscribe();
    const req = httpMock.expectOne(settingsUrl(5));
    expect(req.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();
    req.flush(makeSettings(5));
  });

  it('getSettings() debería devolver la configuración recibida', () => {
    let result: CompanySettings | undefined;
    service.getSettings(5).subscribe((r) => (result = r));
    httpMock.expectOne(settingsUrl(5)).flush(makeSettings(5));
    expect(result?.companyId).toBe(5);
    expect(result?.currency).toBe('COP');
  });

  // ── updateSchedule — URL y verbo (R7.3) ─────────────────────────────────────

  it('updateSchedule() debería llamar a PATCH /company-settings/{companyId}/schedule (R7.3)', () => {
    const body: SchedulePayload = { openingTime: '09:00', closingTime: '20:00' };
    service.updateSchedule(7, body).subscribe();
    const req = httpMock.expectOne(scheduleUrl(7));
    expect(req.request.method).toBe('PATCH');
    expect(req.request.url).toBe(`${baseUrl}/company-settings/7/schedule`);
    expect(req.request.body).toEqual(body);
    req.flush(makeSettings(7));
  });

  it('updateSchedule() no debería incluir el header X-Skip-Error-Interceptor', () => {
    service.updateSchedule(7, { openingTime: '09:00', closingTime: '20:00' }).subscribe();
    const req = httpMock.expectOne(scheduleUrl(7));
    expect(req.request.headers.has('X-Skip-Error-Interceptor')).toBeFalse();
    req.flush(makeSettings(7));
  });

  // ── updateDelivery — URL y verbo (R7.5) ─────────────────────────────────────

  it('updateDelivery() debería llamar a PATCH /company-settings/{companyId}/delivery (R7.5)', () => {
    const body: DeliveryPayload = { ownDelivery: false };
    service.updateDelivery(7, body).subscribe();
    const req = httpMock.expectOne(deliveryUrl(7));
    expect(req.request.method).toBe('PATCH');
    expect(req.request.url).toBe(`${baseUrl}/company-settings/7/delivery`);
    expect(req.request.body).toEqual(body);
    req.flush(makeSettings(7));
  });

  // ── updateCurrency — URL y verbo (R7.6) ─────────────────────────────────────

  it('updateCurrency() debería llamar a PATCH /company-settings/{companyId}/currency (R7.6)', () => {
    const body: CurrencyPayload = { currency: 'USD' };
    service.updateCurrency(7, body).subscribe();
    const req = httpMock.expectOne(currencyUrl(7));
    expect(req.request.method).toBe('PATCH');
    expect(req.request.url).toBe(`${baseUrl}/company-settings/7/currency`);
    expect(req.request.body).toEqual(body);
    req.flush(makeSettings(7));
  });

  // ── updateInvoiceConfig — URL y verbo (R7.8) ────────────────────────────────

  it('updateInvoiceConfig() debería llamar a PATCH /company-settings/{companyId}/invoice-config (R7.8)', () => {
    const body: InvoiceConfigPayload = {
      invoiceConfig: { paperSize: 'Letter', showLogo: false },
    };
    service.updateInvoiceConfig(7, body).subscribe();
    const req = httpMock.expectOne(invoiceConfigUrl(7));
    expect(req.request.method).toBe('PATCH');
    expect(req.request.url).toBe(`${baseUrl}/company-settings/7/invoice-config`);
    expect(req.request.body).toEqual(body);
    req.flush(makeSettings(7));
  });
});
