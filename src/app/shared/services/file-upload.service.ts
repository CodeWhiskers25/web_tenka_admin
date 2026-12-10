import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ImageUrlResponse } from '../interfaces/image-url-response.interface';
import { HANDLE_ERROR_LOCALLY } from '../tokens/handle-error-locally.token';
import { ResourceType } from '../types/resource-type.type';
import { buildFileRoute } from '../utils/build-file-route.util';
import { resolveImageUrl } from '../utils/resolve-image-url.util';

@Injectable({
  providedIn: 'root',
})
export class FileUploadService {
  private http = inject(HttpClient);

  upload(
    companyId: string | number,
    resourceType: ResourceType,
    id: string | number,
    file: File,
  ): Observable<ImageUrlResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<ImageUrlResponse>(this.route(companyId, resourceType, id), formData)
      .pipe(map(this.withResolvedUrl));
  }

  getUrl(
    companyId: string | number,
    resourceType: ResourceType,
    id: string | number,
    context: HttpContext = new HttpContext().set(HANDLE_ERROR_LOCALLY, true),
  ): Observable<ImageUrlResponse> {
    return this.http
      .get<ImageUrlResponse>(this.route(companyId, resourceType, id), { context })
      .pipe(map(this.withResolvedUrl));
  }

  delete(
    companyId: string | number,
    resourceType: ResourceType,
    id: string | number,
  ): Observable<void> {
    return this.http.delete<void>(this.route(companyId, resourceType, id));
  }

  private route(companyId: string | number, resourceType: ResourceType, id: string | number): string {
    return buildFileRoute(environment.baseUrl, companyId, resourceType, id);
  }

  private withResolvedUrl(response: ImageUrlResponse): ImageUrlResponse {
    return { url: resolveImageUrl(response.url) ?? '' };
  }
}
