import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { ActiveApplication } from '../interfaces/active-application.interface';
import { Application } from '../interfaces/application.interface';
import { ApplicationListResponse } from '../interfaces/application-list-response.interface';

@Injectable({
  providedIn: 'root',
})
export class ApplicationService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getApplications(page = 1, limit = 10): Observable<ApplicationListResponse> {
    const params = buildPagedParams(page, limit);
    return this.http.get<ApplicationListResponse>(`${this.baseUrl}/application`, { params });
  }

  getApplication(id: number): Observable<Application> {
    return this.http.get<Application>(`${this.baseUrl}/application/${id}`);
  }

  getActiveApplications(): Observable<ActiveApplication[]> {
    return this.http.get<ActiveApplication[]>(`${this.baseUrl}/application/all`);
  }
}
