import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { httpErrorInterceptor } from './http-error-interceptor';
import { MainService } from '../services/main-service';
import ErrorResponseEnum from '../modules/enums/error-response-enum';

const UPLOAD_URL = '/file/upload';

interface ImageErrorCase {
  readonly descripcion: string;
  readonly httpStatus: number;
  readonly body: object;
  readonly mensajeEsperado: string;
}

const MENSAJE_PERMISOS = 'No tiene permisos para subir imágenes';

const IMAGE_ERROR_CASES: readonly ImageErrorCase[] = [
  {
    descripcion: '413 muestra el mensaje de tamaño máximo',
    httpStatus: 413,
    body: { msg: 'La imagen supera el tamaño máximo permitido' },
    mensajeEsperado: 'La imagen supera el tamaño máximo permitido',
  },
  {
    descripcion: '415 muestra el mensaje de formato no soportado',
    httpStatus: 415,
    body: { msg: 'Formato de imagen no soportado' },
    mensajeEsperado: 'Formato de imagen no soportado',
  },
  {
    descripcion: '400 con permission_denied muestra el mensaje de permisos del backend',
    httpStatus: 400,
    body: { msg: MENSAJE_PERMISOS, status: ErrorResponseEnum.PermissionDenied },
    mensajeEsperado: MENSAJE_PERMISOS,
  },
];

describe('httpErrorInterceptor (mensajes de error de imagen)', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let mainService: MainService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    mainService = TestBed.inject(MainService);
    spyOn(mainService, 'modalError');
  });

  afterEach(() => httpMock.verify());

  IMAGE_ERROR_CASES.forEach(({ descripcion, httpStatus, body, mensajeEsperado }) => {
    it(descripcion, () => {
      let errorRecibido: number | undefined;
      httpClient.post(UPLOAD_URL, new FormData()).subscribe({
        error: (error) => (errorRecibido = error.status),
      });

      httpMock.expectOne(UPLOAD_URL).flush(body, { status: httpStatus, statusText: 'Error' });

      expect(mainService.modalError).toHaveBeenCalledTimes(1);
      expect(mainService.modalError).toHaveBeenCalledWith(
        jasmine.objectContaining({ errorMsg: mensajeEsperado, alertType: 'ERROR', isOpenModal: true })
      );
      expect(errorRecibido).toBe(httpStatus);
    });
  });
});
