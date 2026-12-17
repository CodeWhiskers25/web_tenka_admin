import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { EmployeeCreateRequest } from '../interfaces/employee-create-request.interface';
import { EmployeeCreateResponse } from '../interfaces/employee-create-response.interface';
import { EmployeeListResponse } from '../interfaces/employee-list-response.type';
import { EmployeeToggleActiveResponse } from '../interfaces/employee-toggle-active-response.interface';
import { EmployeeTransferRequest } from '../interfaces/employee-transfer-request.interface';
import { EmployeeTransferResponse } from '../interfaces/employee-transfer-response.interface';
import { UserDocumentView } from '../interfaces/user-document-view.interface';
import { DocumentType } from '../interfaces/document-type.type';

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getEmployees(
    companyId: number,
    page = 1,
    limit = 10,
    search = '',
  ): Observable<EmployeeListResponse> {
    const params = buildPagedParams(page, limit, search);

    return this.http.get<EmployeeListResponse>(
      `${this.baseUrl}/employee/${companyId}`,
      { params },
    );
  }

  getUserByDocument(
    document: string,
    documentType?: DocumentType,
  ): Observable<UserDocumentView> {
    let params = new HttpParams();
    if (documentType) params = params.set('documentType', documentType);

    return this.http.get<UserDocumentView>(
      `${this.baseUrl}/user/document/${encodeURIComponent(document)}`,
      { params },
    );
  }

  createEmployee(
    companyId: number,
    body: EmployeeCreateRequest,
  ): Observable<EmployeeCreateResponse> {
    return this.http.post<EmployeeCreateResponse>(
      `${this.baseUrl}/employee/${companyId}/full`,
      body,
    );
  }

  transferEmployee(
    companyId: number,
    body: EmployeeTransferRequest,
  ): Observable<EmployeeTransferResponse> {
    return this.http.put<EmployeeTransferResponse>(
      `${this.baseUrl}/employee/${companyId}`,
      body,
    );
  }
  toggleActive(authId: number): Observable<EmployeeToggleActiveResponse> {
    return this.http.put<EmployeeToggleActiveResponse>(
      `${this.baseUrl}/auth/${authId}/toggle-active`,
      {},
    );
  }
}
