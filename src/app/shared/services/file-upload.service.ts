import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class FileUploadService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  upload(
    companyId: string | number,
    resourceType: string,
    id: string | number,
    file: File,
  ): Observable<any> {
    const formData = new FormData();
    formData.append('file', file, 'logo');
    return this.http.post(
      `${this.baseUrl}/file/${companyId}/${resourceType}/${id}/logo`,
      formData,
    );
  }

  getUrl(
    companyId: string | number,
    resourceType: string,
    id: string | number,
    context?: HttpContext,
  ): Observable<{ url: string }> {
    return this.http.get<{ url: string }>(
      `${this.baseUrl}/file/${companyId}/${resourceType}/${id}/logo`,
      { context },
    );
  }
}
