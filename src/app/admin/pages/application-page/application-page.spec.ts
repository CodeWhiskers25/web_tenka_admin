import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { ApplicationPage } from './application-page';
import { Application } from '../../interfaces/application.interface';
import { ApplicationListResponse } from '../../interfaces/application-list-response.interface';
import { environment } from '../../../../environments/environment';

describe('ApplicationPage', () => {
  let httpMock: HttpTestingController;
  const listUrl = `${environment.baseUrl}/application`;

  const makeApplication = (id: number): Application => ({
    id,
    name: `App ${id}`,
    description: `Descripción ${id}`,
    token: `token-${id}`,
    isActive: true,
    isDelete: false,
  });

  const makeResponse = (
    page: number,
    limit: number,
    total: number,
    items: Application[] = [],
  ): ApplicationListResponse => ({
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNextPage: page * limit < total,
    items,
  });

  const setup = () => {
    TestBed.configureTestingModule({
      imports: [ApplicationPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    return TestBed.createComponent(ApplicationPage).componentInstance;
  };

  const expectList = () =>
    httpMock.expectOne((r) => r.method === 'GET' && r.url === listUrl);

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('carga la primera página y expone items, total, page y limit', () => {
    const component = setup();
    const items = [makeApplication(1), makeApplication(2)];

    const req = expectList();
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush(makeResponse(1, 10, 2, items));

    expect(component.data()).toEqual(items);
    expect(component.total()).toBe(2);
    expect(component.columns.map((c) => c.key)).toEqual(['name', 'description', 'isActive']);
    expect(component.isLoading()).toBeFalse();
  });

  it('al cambiar de página solicita page y limit indicados', () => {
    const component = setup();
    expectList().flush(makeResponse(1, 10, 30));

    component.onPageChange({ page: 3, pageSize: 10 });

    const req = expectList();
    expect(req.request.params.get('page')).toBe('3');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush(makeResponse(3, 10, 30, [makeApplication(21)]));

    expect(component.page()).toBe(3);
    expect(component.data().length).toBe(1);
  });

  it('un error de listado conserva el estado previo', () => {
    const component = setup();
    const items = [makeApplication(1)];
    expectList().flush(makeResponse(1, 10, 1, items));

    component.loadApplications(1, 10);
    expectList().flush({ msg: 'fallo' }, { status: 500, statusText: 'Error' });

    expect(component.data()).toEqual(items);
    expect(component.total()).toBe(1);
    expect(component.isLoading()).toBeFalse();
  });
});
