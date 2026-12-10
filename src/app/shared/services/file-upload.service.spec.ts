import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { HANDLE_ERROR_LOCALLY } from '../tokens/handle-error-locally.token';
import { buildFileRoute } from '../utils/build-file-route.util';
import { FileUploadService } from './file-upload.service';

describe('FileUploadService', () => {
  const companyId = 7;
  const resourceId = 15;
  const url = buildFileRoute(environment.baseUrl, companyId, 'product', resourceId);
  const forbiddenHeaders = ['user-id', 'x-user-id', 'company-user', 'x-company-user'];
  const forbiddenBodyKeys = ['userId', 'user_id', 'companyUserId', 'company_user_id'];

  let service: FileUploadService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FileUploadService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  describe('upload', () => {
    const file = new File(['content'], 'logo.png', { type: 'image/png' });

    it('sends a POST with a single "file" field and emits the 201 response', () => {
      let result: { url: string } | undefined;
      service.upload(companyId, 'product', resourceId, file).subscribe((r) => (result = r));

      const req = httpMock.expectOne(url);
      expect(req.request.method).toBe('POST');
      const body = req.request.body as FormData;
      expect(body instanceof FormData).toBeTrue();
      expect(Array.from(body.keys())).toEqual(['file']);
      expect(body.get('file')).toBe(file);

      req.flush({ url: 'https://cdn.test/logo.png' }, { status: 201, statusText: 'Created' });
      expect(result).toEqual({ url: 'https://cdn.test/logo.png' });
    });

    it('does not set Content-Type manually', () => {
      service.upload(companyId, 'product', resourceId, file).subscribe();

      const req = httpMock.expectOne(url);
      expect(req.request.headers.has('Content-Type')).toBeFalse();
      req.flush({ url: 'https://cdn.test/logo.png' }, { status: 201, statusText: 'Created' });
    });

    it('sends no user or company-user data in body or headers', () => {
      service.upload(companyId, 'product', resourceId, file).subscribe();

      const req = httpMock.expectOne(url);
      const body = req.request.body as FormData;
      forbiddenBodyKeys.forEach((key) => expect(body.has(key)).toBeFalse());
      forbiddenHeaders.forEach((header) => expect(req.request.headers.has(header)).toBeFalse());
      req.flush({ url: '/files/logo.png' }, { status: 201, statusText: 'Created' });
    });
  });

  describe('getUrl', () => {
    it('sends a GET and emits the 200 response', () => {
      let result: { url: string } | undefined;
      service.getUrl(companyId, 'product', resourceId).subscribe((r) => (result = r));

      const req = httpMock.expectOne(url);
      expect(req.request.method).toBe('GET');
      expect(req.request.body).toBeNull();
      req.flush({ url: 'https://cdn.test/logo.png' }, { status: 200, statusText: 'OK' });
      expect(result).toEqual({ url: 'https://cdn.test/logo.png' });
    });

    it('handles 404 locally and propagates the error to the caller', () => {
      let error: HttpErrorResponse | undefined;
      service.getUrl(companyId, 'product', resourceId).subscribe({ error: (e) => (error = e) });

      const req = httpMock.expectOne(url);
      expect(req.request.context.get(HANDLE_ERROR_LOCALLY)).toBeTrue();
      req.flush({ msg: 'Imagen no encontrada' }, { status: 404, statusText: 'Not Found' });
      expect(error?.status).toBe(404);
    });

    it('sends no user or company-user headers', () => {
      service.getUrl(companyId, 'product', resourceId).subscribe();

      const req = httpMock.expectOne(url);
      forbiddenHeaders.forEach((header) => expect(req.request.headers.has(header)).toBeFalse());
      req.flush({ url: '' }, { status: 200, statusText: 'OK' });
    });
  });

  describe('delete', () => {
    it('sends a DELETE and completes on 204 without a body', () => {
      let completed = false;
      let emitted: unknown = 'unset';
      service.delete(companyId, 'product', resourceId).subscribe({
        next: (value) => (emitted = value),
        complete: () => (completed = true),
      });

      const req = httpMock.expectOne(url);
      expect(req.request.method).toBe('DELETE');
      expect(req.request.body).toBeNull();
      forbiddenHeaders.forEach((header) => expect(req.request.headers.has(header)).toBeFalse());
      req.flush(null, { status: 204, statusText: 'No Content' });

      expect(completed).toBeTrue();
      expect(emitted).toBeNull();
    });
  });
});
