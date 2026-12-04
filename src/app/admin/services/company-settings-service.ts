import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CompanySettings } from '../interfaces/company-settings.interface';
import { CurrencyPayload } from '../interfaces/currency-payload.interface';
import { DeliveryPayload } from '../interfaces/delivery-payload.interface';
import { InvoiceConfigPayload } from '../interfaces/invoice-config-payload.interface';
import { SchedulePayload } from '../interfaces/schedule-payload.interface';

@Injectable({
  providedIn: 'root'
})
export class CompanySettingsService {

  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getSettings(companyId: number): Observable<CompanySettings> {
    return this.http.get<CompanySettings>(
      `${this.baseUrl}/company-settings/${companyId}`
    );
  }

  updateSchedule(companyId: number, body: SchedulePayload): Observable<CompanySettings> {
    return this.http.patch<CompanySettings>(
      `${this.baseUrl}/company-settings/${companyId}/schedule`,
      body
    );
  }

  updateDelivery(companyId: number, body: DeliveryPayload): Observable<CompanySettings> {
    return this.http.patch<CompanySettings>(
      `${this.baseUrl}/company-settings/${companyId}/delivery`,
      body
    );
  }

  updateCurrency(companyId: number, body: CurrencyPayload): Observable<CompanySettings> {
    return this.http.patch<CompanySettings>(
      `${this.baseUrl}/company-settings/${companyId}/currency`,
      body
    );
  }

  updateInvoiceConfig(companyId: number, body: InvoiceConfigPayload): Observable<CompanySettings> {
    return this.http.patch<CompanySettings>(
      `${this.baseUrl}/company-settings/${companyId}/invoice-config`,
      body
    );
  }
}
