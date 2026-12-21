import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { httpErrorInterceptor } from './http-error-interceptor';
import { MainService } from '../services/main-service';
import ErrorResponseEnum from '../modules/enums/error-response-enum';

const URL = '/modifier-groups';
const PERMISSION_MESSAGE = 'No tiene permisos para realizar esta acción';

describe('httpErrorInterceptor (mensaje de permisos 400)', () => {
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

  const bodies = [
    { descripcion: 'con status permission_denied', body: { msg: PERMISSION_MESSAGE, status: ErrorResponseEnum.PermissionDenied } },
    { descripcion: 'sin status', body: { msg: PERMISSION_MESSAGE } },
  ];

  bodies.forEach(({ descripcion, body }) => {
    it(`muestra al usuario el mensaje de permisos cuando responde 400 ${descripcion}`, () => {
      let errorStatus: number | undefined;
      httpClient.post(URL, {}).subscribe({ error: (error) => (errorStatus = error.status) });
      httpMock.expectOne(URL).flush(body, { status: 400, statusText: 'Bad Request' });
      expect(mainService.modalError).toHaveBeenCalledOnceWith(
        jasmine.objectContaining({ errorMsg: PERMISSION_MESSAGE, alertType: 'ERROR', isOpenModal: true })
      );
      expect(errorStatus).toBe(400);
    });
  });
});
