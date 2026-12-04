import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { CreateInventoryBody } from '../interfaces/create-inventory-body.interface';
import { CreateMovementBody } from '../interfaces/create-movement-body.interface';
import { InventoryResponse } from '../interfaces/inventory-response.interface';
import { UpdateInventoryBody } from '../interfaces/update-inventory-body.interface';
import { InventoryHistoryParams } from '../interfaces/inventory-history-params.interface';
import { InventoryHistoryResponse } from '../interfaces/inventory-history-response.interface';

@Injectable({
  providedIn: 'root',
})
export class InventoryService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getInventory(
    companyId: number,
    page: number = 1,
    limit: number = 10,
    search: string = '',
    unitMeasure: string = '',
    isActive?: boolean
  ): Observable<InventoryResponse> {
    let params = buildPagedParams(page, limit, search);
    if (unitMeasure) params = params.set('unitMeasure', unitMeasure);
    if (isActive !== undefined) params = params.set('isActive', String(isActive));
    return this.http.get<InventoryResponse>(`${this.baseUrl}/inventory/${companyId}`, { params });
  }

  getAlerts(
    companyId: number,
    page: number = 1,
    limit: number = 10
  ): Observable<InventoryResponse> {
    const params = buildPagedParams(page, limit);
    return this.http.get<InventoryResponse>(`${this.baseUrl}/inventory/${companyId}/alerts`, {
      params,
    });
  }

  createInventory(
    companyId: number,
    body: CreateInventoryBody
  ): Observable<{ msg: string }> {
    return this.http.post<{ msg: string }>(`${this.baseUrl}/inventory/${companyId}`, body);
  }

  createMovement(
    companyId: number,
    body: CreateMovementBody
  ): Observable<{ msg: string; newStock: number }> {
    return this.http.post<{ msg: string; newStock: number }>(
      `${this.baseUrl}/inventory/${companyId}/movement`,
      body
    );
  }

  updateInventory(
    companyId: number,
    id: number,
    body: UpdateInventoryBody
  ): Observable<{ msg: string }> {
    return this.http.put<{ msg: string }>(
      `${this.baseUrl}/inventory/${companyId}/${id}`,
      body
    );
  }

  deleteInventory(companyId: number, id: number): Observable<{ msg: string }> {
    return this.http.delete<{ msg: string }>(
      `${this.baseUrl}/inventory/${companyId}/${id}`
    );
  }

  getInventoryHistory(
    companyId: number,
    params: InventoryHistoryParams = {}
  ): Observable<InventoryHistoryResponse> {
    let httpParams = buildPagedParams(params.page ?? 1, params.limit ?? 10, params.search);
    if (params.type) httpParams = httpParams.set('type', params.type);
    if (params.reasonType) httpParams = httpParams.set('reasonType', params.reasonType);
    if (params.dateFrom) httpParams = httpParams.set('dateFrom', params.dateFrom);
    if (params.dateTo) httpParams = httpParams.set('dateTo', params.dateTo);
    return this.http.get<InventoryHistoryResponse>(
      `${this.baseUrl}/inventory-movement/${companyId}`,
      { params: httpParams }
    );
  }
}
