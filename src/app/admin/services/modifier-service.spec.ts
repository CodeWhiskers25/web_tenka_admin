import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import { ModifierService } from './modifier-service';
import { environment } from '../../../environments/environment';
import { NO_ACTIVE_COMPANY_MESSAGE } from '../../shared/constants/no-active-company-message.constant';

interface RouteCase {
  name: string;
  method: string;
  path: string;
  body: unknown;
  call: (service: ModifierService) => Observable<unknown>;
}

const companyId = 7;

const routeCases: RouteCase[] = [
  { name: 'getGroups', method: 'GET', path: '', body: null, call: (s) => s.getGroups(companyId) },
  { name: 'createGroup', method: 'POST', path: '', body: { name: 'Salsas' }, call: (s) => s.createGroup(companyId, { name: 'Salsas' }) },
  { name: 'updateGroup', method: 'PUT', path: '/1', body: { name: 'Nuevo' }, call: (s) => s.updateGroup(companyId, 1, { name: 'Nuevo' }) },
  { name: 'deleteGroup', method: 'DELETE', path: '/1', body: null, call: (s) => s.deleteGroup(companyId, 1) },
  { name: 'addOption', method: 'POST', path: '/1/option', body: { productId: 2 }, call: (s) => s.addOption(companyId, 1, { productId: 2 }) },
  { name: 'updateOption', method: 'PUT', path: '/1/option/2', body: { isActive: false }, call: (s) => s.updateOption(companyId, 1, 2, { isActive: false }) },
  { name: 'removeOption', method: 'DELETE', path: '/1/option/2', body: null, call: (s) => s.removeOption(companyId, 1, 2) },
  { name: 'getProductAssignments', method: 'GET', path: '/product/3', body: null, call: (s) => s.getProductAssignments(companyId, 3) },
  {
    name: 'createAssignment',
    method: 'POST',
    path: '/product/3/assignment',
    body: { modifierGroupId: 1, minSelection: 0, maxSelection: 2 },
    call: (s) => s.createAssignment(companyId, 3, { modifierGroupId: 1, minSelection: 0, maxSelection: 2 }),
  },
  {
    name: 'updateAssignment',
    method: 'PUT',
    path: '/product/3/assignment/4',
    body: { minSelection: 1 },
    call: (s) => s.updateAssignment(companyId, 3, 4, { minSelection: 1 }),
  },
  { name: 'removeAssignment', method: 'DELETE', path: '/product/3/assignment/4', body: null, call: (s) => s.removeAssignment(companyId, 3, 4) },
  {
    name: 'validateSelection',
    method: 'POST',
    path: '/menu-item/5/selection',
    body: { optionIds: [1, 2] },
    call: (s) => s.validateSelection(companyId, 5, { optionIds: [1, 2] }),
  },
];

describe('ModifierService', () => {
  let service: ModifierService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ModifierService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  routeCases.forEach(({ name, method, path, body, call }) => {
    it(`${name} envía ${method} a /modifier/:companyId${path}`, () => {
      const response = { ok: true };
      let received: unknown;

      call(service).subscribe((value) => (received = value));

      const request = httpMock.expectOne(`${environment.baseUrl}/modifier/${companyId}${path}`);
      expect(request.request.method).toBe(method);
      expect(request.request.body).toEqual(body);
      request.flush(response);
      expect(received).toEqual(response);
    });
  });

  it('rechaza sin enviar solicitud cuando no hay empresa activa', () => {
    const errors: Error[] = [];

    service.getGroups(null).subscribe({ error: (error: Error) => errors.push(error) });
    service.createGroup(undefined, { name: 'x' }).subscribe({ error: (error: Error) => errors.push(error) });
    service.validateSelection(null, 5, { optionIds: [1] }).subscribe({ error: (error: Error) => errors.push(error) });

    expect(errors.length).toBe(3);
    errors.forEach((error) => expect(error.message).toBe(NO_ACTIVE_COMPANY_MESSAGE));
    httpMock.expectNone(() => true);
  });
});
