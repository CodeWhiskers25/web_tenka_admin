import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ERROR_FALLBACK_MESSAGE } from '../../shared/tokens/error-fallback-message.token';
import { ModuleApp } from '../interfaces/module-app.interface';

@Injectable({
  providedIn: 'root',
})
export class ModuleAppService {
  private static readonly LOAD_ERROR_MESSAGE = 'No se pudieron cargar los módulos';

  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getModules(applicationId?: number, skipErrorInterceptor = false): Observable<ModuleApp[]> {
    const params =
      applicationId === undefined
        ? new HttpParams()
        : new HttpParams().set('applicationId', applicationId);
    const context = new HttpContext().set(
      ERROR_FALLBACK_MESSAGE,
      ModuleAppService.LOAD_ERROR_MESSAGE,
    );

    return this.http.get<ModuleApp[]>(`${this.baseUrl}/module-app`, {
      params,
      context,
    });
  }

  getModule(id: number): Observable<ModuleApp> {
    return this.http.get<ModuleApp>(`${this.baseUrl}/module-app/${id}`);
  }
}
