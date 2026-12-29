import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HANDLE_ERROR_LOCALLY } from '../../shared/tokens/handle-error-locally.token';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { ORDER_VOID_ACTIONS } from '../constants/order-void-actions.constant';
import { OrderVoidReasonPayload } from '../interfaces/order-void-reason-payload.interface';
import { OrderVoidAction } from '../type/order-void-action.type';
import { Order } from '../interfaces/order.interface';
import { OrderFilters } from '../interfaces/order-filters.interface';
import { OrderResponse } from '../interfaces/order-response.interface';
import { buildOrderParams } from '../utils/build-order-params.util';
@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;
  getOrders(
    companyId: number | null | undefined,
    page: number = 1,
    limit: number = 10,
    filters?: OrderFilters,
  ): Observable<OrderResponse> {
    const params = buildOrderParams(filters, { page, limit });
    return withCompanyId(companyId, (id) =>
      this.http.get<OrderResponse>(`${this.baseUrl}/order/${id}`, { params }),
    );
  }
  getOrder(companyId: number | null | undefined, orderId: string): Observable<Order> {
    return withCompanyId(companyId, (id) =>
      this.http.get<Order>(`${this.baseUrl}/order/${id}/${orderId}`),
    );
  }
  changeVoidStatus(
    companyId: number | null | undefined,
    orderId: string,
    action: OrderVoidAction,
    reason?: string,
  ): Observable<Order> {
    const config = ORDER_VOID_ACTIONS[action];
    const body: OrderVoidReasonPayload | null = config.requiresReason ? { reason: reason ?? '' } : null;
    return withCompanyId(companyId, (id) =>
      this.http.post<Order>(`${this.baseUrl}/order/${id}/${orderId}/${config.path}`, body, {
        context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true),
      }),
    );
  }
}
