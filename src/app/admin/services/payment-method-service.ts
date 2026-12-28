import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HANDLE_ERROR_LOCALLY } from '../../shared/tokens/handle-error-locally.token';
import { cloneCatalogItem } from '../../shared/utils/clone-catalog-item.util';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { CreatePaymentMethodBody } from '../interfaces/create-payment-method-body.interface';
import { MessageResponse } from '../interfaces/message-response.interface';
import { PaymentMethod } from '../interfaces/payment-method.interface';
import { PaymentMethodAllResponse } from '../interfaces/payment-method-all-response.interface';
import { PaymentMethodFilters } from '../interfaces/payment-method-filters.interface';
import { PaymentMethodResponse } from '../interfaces/payment-method-response.interface';
import { SetPaymentMethodActiveBody } from '../interfaces/set-payment-method-active-body.interface';
import { UpdatePaymentMethodBody } from '../interfaces/update-payment-method-body.interface';
import { buildPaymentMethodParams } from '../utils/build-payment-method-params.util';

@Injectable({
  providedIn: 'root'
})
export class PaymentMethodService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  private localErrorContext(): HttpContext {
    return new HttpContext().set(HANDLE_ERROR_LOCALLY, true);
  }

  getPaymentMethods(
    companyId: number | null | undefined,
    page: number = 1,
    limit: number = 25,
    filters?: PaymentMethodFilters,
  ): Observable<PaymentMethodResponse> {
    const params = buildPaymentMethodParams(filters, { page, limit });
    return withCompanyId(companyId, (id) =>
      this.http.get<PaymentMethodResponse>(`${this.baseUrl}/payment-method/${id}`, { params }),
    );
  }

  getAllPaymentMethods(
    companyId: number | null | undefined,
    filters?: PaymentMethodFilters,
  ): Observable<PaymentMethodAllResponse> {
    const params = buildPaymentMethodParams(filters);
    return withCompanyId(companyId, (id) =>
      this.http.get<PaymentMethodAllResponse>(`${this.baseUrl}/payment-method/${id}/all`, { params }),
    );
  }

  getActivePaymentMethods(companyId: number | null | undefined): Observable<PaymentMethodAllResponse> {
    return this.getAllPaymentMethods(companyId, { isActive: true });
  }

  getPaymentMethod(companyId: number | null | undefined, paymentMethodId: number): Observable<PaymentMethod> {
    return withCompanyId(companyId, (id) =>
      this.http.get<PaymentMethod>(`${this.baseUrl}/payment-method/${id}/${paymentMethodId}`),
    );
  }

  createPaymentMethod(companyId: number | null | undefined, body: CreatePaymentMethodBody): Observable<PaymentMethod> {
    const payload: CreatePaymentMethodBody = { name: body.name };
    return withCompanyId(companyId, (id) =>
      this.http.post<PaymentMethod>(`${this.baseUrl}/payment-method/${id}`, payload, {
        context: this.localErrorContext(),
      }),
    );
  }

  updatePaymentMethod(
    companyId: number | null | undefined,
    paymentMethodId: number,
    body: UpdatePaymentMethodBody,
  ): Observable<MessageResponse> {
    const payload: UpdatePaymentMethodBody = {};
    if (body.name !== undefined) payload.name = body.name;
    if (body.isActive !== undefined) payload.isActive = body.isActive;
    return withCompanyId(companyId, (id) =>
      this.http.put<MessageResponse>(`${this.baseUrl}/payment-method/${id}/${paymentMethodId}`, payload, {
        context: this.localErrorContext(),
      }),
    );
  }

  setPaymentMethodActive(
    companyId: number | null | undefined,
    paymentMethodId: number,
    isActive: boolean,
  ): Observable<MessageResponse> {
    const body: SetPaymentMethodActiveBody = { isActive };
    return withCompanyId(companyId, (id) =>
      this.http.patch<MessageResponse>(`${this.baseUrl}/payment-method/${id}/${paymentMethodId}/active`, body, {
        context: this.localErrorContext(),
      }),
    );
  }

  deletePaymentMethod(companyId: number | null | undefined, paymentMethodId: number): Observable<MessageResponse> {
    return withCompanyId(companyId, (id) =>
      this.http.delete<MessageResponse>(`${this.baseUrl}/payment-method/${id}/${paymentMethodId}`, {
        context: this.localErrorContext(),
      }),
    );
  }

  clonePaymentMethod(
    companyId: number | null | undefined,
    paymentMethodId: number,
    targetCompanyId: number,
  ): Observable<PaymentMethod> {
    return withCompanyId(companyId, (id) =>
      cloneCatalogItem<PaymentMethod>(this.http, this.baseUrl, 'payment_method', id, paymentMethodId, targetCompanyId),
    );
  }
}
