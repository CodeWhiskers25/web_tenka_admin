import { computed, Provider, Signal, signal, WritableSignal } from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import * as fc from 'fast-check';

import { EmployeePage } from './employee-page';
import { UserService } from '../../services/user-service';
import { CompanyService } from '../../services/company-service';
import { Company } from '../../interfaces/company.interface';
import { User } from '../../interfaces/user.interface';
import { Permission } from '../../interfaces/permission.interface';
import {
  Employee,
} from '../../interfaces/employee.interface';
import { FormEmployee } from './components/form-employee/form-employee';
import { EmployeeListResponse } from '../../interfaces/employee-list-response.type';
import { MainService } from '../../../shared/services/main-service';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { environment } from '../../../../environments/environment';

const provideActiveCompany = (companyId: number | null): Provider => ({
  provide: CompanyService,
  useValue: {
    activeCompany: signal<Company | null>(companyId == null ? null : ({ id: companyId } as Company)),
  },
});

describe('EmployeePage', () => {
  let fixture: ComponentFixture<EmployeePage>;
  let component: EmployeePage;
  let httpMock: HttpTestingController;
  const COMPANY_ID = 7;
  const listUrl = `${environment.baseUrl}/employee/${COMPANY_ID}`;
  const userServiceMock: Partial<UserService> = {
    profile: signal<User | null>({ companyId: COMPANY_ID } as User),
    hasPermission: () => signal(true),
  };

  const makeListResponse = (
    page: number,
    limit: number,
    total: number,
    employees: Employee[] = [],
  ): EmployeeListResponse =>
    ({
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasNextPage: page * limit < total,
      employees,
    }) as EmployeeListResponse;

  const makeEmployee = (authId: number): Employee => ({
    authId,
    userName: `usuario${authId}`,
    document: `doc${authId}`,
    companyName: 'Compañía',
    firstName: 'Juan',
    lastName: 'Pérez',
    fullName: 'Juan Pérez',
    roleNames: 'Admin, Supervisor',
    isActive: true,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UserService, useValue: userServiceMock },
        provideActiveCompany(COMPANY_ID),
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
  });

  const createComponent = (): EmployeePage => {
    fixture = TestBed.createComponent(EmployeePage);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    component = createComponent();

    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    req.flush(makeListResponse(1, 10, 0));

    expect(component).toBeTruthy();
  });

  it('Property 2: la paginación usa page = N conservando el limit y el search vigentes', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        fc.integer({ min: 1, max: 10_000 }),
        fc.string(),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (limit, total, searchTerm, pageSelector) => {
          component = createComponent();
          const initReq = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          initReq.flush(makeListResponse(1, limit, total));

          component.search.set(searchTerm);

          const totalPages = Math.max(1, Math.ceil(total / limit));
          const clampedPage = Math.min(
            totalPages,
            1 + Math.floor(pageSelector * totalPages),
          );

          component.onPageChange({ page: clampedPage, pageSize: limit });

          const req = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );

          expect(req.request.params.get('page')).toBe(String(clampedPage));

          expect(req.request.params.get('limit')).toBe(String(limit));

          const term = searchTerm.trim();
          if (term) {
            expect(req.request.params.get('search')).toBe(term);
          } else {
            expect(req.request.params.has('search')).toBeFalse();
          }

          req.flush(makeListResponse(clampedPage, limit, total));
          httpMock.verify();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Property 3: un error de listado preserva el estado previo (data/total/page/limit)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        fc.integer({ min: 1, max: 10_000 }),
        fc.integer({ min: 2, max: 50 }),
        fc.constantFrom(400, 403, 404, 409, 422, 500, 503),
        (limit, total, targetPage, errorStatus) => {
          component = createComponent();
          const initReq = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          initReq.flush(makeListResponse(1, limit, total));

          const prevData = component.data();
          const prevTotal = component.total();
          const prevPage = component.page();
          const prevPageSize = component.pageSize();

          component.onPageChange({ page: targetPage, pageSize: limit });
          const req = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          req.flush('error', {
            status: errorStatus,
            statusText: 'Error',
          });

          expect(component.data()).toBe(prevData);
          expect(component.total()).toBe(prevTotal);
          expect(component.page()).toBe(prevPage);
          expect(component.pageSize()).toBe(prevPageSize);

          expect(component.isLoading()).toBeFalse();

          httpMock.verify();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Property 10: la disponibilidad de cada acción refleja el permiso y reacciona a sus cambios', () => {
    const ACTIONS = ['R', 'C', 'U'] as const;
    type Action = (typeof ACTIONS)[number];

    const grantedSetArb = fc
      .record({
        R: fc.boolean(),
        C: fc.boolean(),
        U: fc.boolean(),
      })
      .map(
        (flags) =>
          new Set<Action>(ACTIONS.filter((a) => flags[a])),
      );

    fc.assert(
      fc.property(grantedSetArb, grantedSetArb, (firstSet, secondSet) => {
        const permissions: WritableSignal<Permission[]> = signal<Permission[]>(
          [],
        );

        const toPermissions = (granted: Set<Action>): Permission[] => [
          { module: 'employee', type: [...granted] },
        ];

        const reactiveUserServiceMock: Partial<UserService> = {
          profile: signal<User | null>({ companyId: COMPANY_ID } as User),
          permissions,
          hasPermission: (module: string, permission: string): Signal<boolean> =>
            computed(() =>
              (permissions().find((p) => p.module === module)?.type ?? []).some(
                (t) => t.includes(permission),
              ),
            ),
        };

        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
          imports: [EmployeePage],
          providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            provideRouter([]),
            { provide: UserService, useValue: reactiveUserServiceMock },
            provideActiveCompany(COMPANY_ID),
          ],
        });
        httpMock = TestBed.inject(HttpTestingController);

        const signalFor = (
          c: EmployeePage,
        ): Record<Action, Signal<boolean>> => ({
          R: c.canRead,
          C: c.canCreate,
          U: c.canTransfer,
        });

        permissions.set(toPermissions(firstSet));

        component = createComponent();

        const initReq = httpMock.expectOne(
          (r) => r.method === 'GET' && r.url === listUrl,
        );
        initReq.flush(makeListResponse(1, 10, 0));

        const first = signalFor(component);
        for (const action of ACTIONS) {
          expect(first[action]())
            .withContext(`inicial acción ${action}`)
            .toBe(firstSet.has(action));
        }

        permissions.set(toPermissions(secondSet));

        const second = signalFor(component);
        for (const action of ACTIONS) {
          expect(second[action]())
            .withContext(`tras cambio acción ${action}`)
            .toBe(secondSet.has(action));
        }

        httpMock.verify();
      }),
      { numRuns: 100 },
    );
  });

  it('vincula la EmployeeListResponse a los signals y expone las columnas del payload (R1.2, R1.3)', () => {
    component = createComponent();

    const employees = [makeEmployee(1), makeEmployee(2)];
    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    req.flush(makeListResponse(3, 25, 2, employees));

    expect(component.data()).toEqual(employees);
    expect(component.total()).toBe(2);
    expect(component.page()).toBe(3);
    expect(component.pageSize()).toBe(25);

    expect(component.columns.map((c) => c.key)).toEqual([
      'userName',
      'document',
      'fullName',
      'roleNames',
      'isActive',
    ]);
  });

  it('aplica debounce: un tecleo rápido produce una sola petición con page=1 (R1.5)', fakeAsync(() => {
    component = createComponent();

    const initReq = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    initReq.flush(makeListResponse(1, 10, 0));

    component.onSearch('a');
    component.onSearch('an');
    component.onSearch('ana');

    httpMock.expectNone((r) => r.method === 'GET' && r.url === listUrl);

    tick(400);
    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('search')).toBe('ana');
    req.flush(makeListResponse(1, 10, 0));

    expect(component.search()).toBe('ana');
    expect(component.page()).toBe(1);
  }));

  it('aplica distinctUntilChanged: el mismo término no re-dispara la petición (R1.5)', fakeAsync(() => {
    component = createComponent();

    const initReq = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    initReq.flush(makeListResponse(1, 10, 0));

    component.onSearch('ana');
    tick(400);
    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    expect(req.request.params.get('search')).toBe('ana');
    req.flush(makeListResponse(1, 10, 0));

    component.onSearch('ana');
    tick(400);
    httpMock.expectNone((r) => r.method === 'GET' && r.url === listUrl);
  }));

  it('sin companyId resuelto no llama al servicio y la tabla queda vacía (R1.6)', () => {
    const noCompanyUserServiceMock: Partial<UserService> = {
      profile: signal<User | null>({} as User),
      hasPermission: () => signal(true),
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UserService, useValue: noCompanyUserServiceMock },
        provideActiveCompany(null),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);

    component = createComponent();

    httpMock.expectNone((r) => r.method === 'GET' && r.url === listUrl);

    expect(component.data()).toEqual([]);
    expect(component.total()).toBe(0);
  });

  it('con employees vacío deja la tabla sin filas y refleja la ausencia de resultados (R1.9)', () => {
    component = createComponent();

    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    req.flush(makeListResponse(1, 10, 0, []));

    expect(component.data()).toEqual([]);
    expect(component.data().length).toBe(0);
    expect(component.total()).toBe(0);
    expect(component.isLoading()).toBeFalse();
  });

  it('newEmployee() sin permiso de creación no abre la UI ni llama al servicio y avisa (R4.6)', () => {
    const noPermsUserServiceMock: Partial<UserService> = {
      profile: signal<User | null>({ companyId: COMPANY_ID } as User),
      hasPermission: () => signal(false),
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UserService, useValue: noPermsUserServiceMock },
        provideActiveCompany(COMPANY_ID),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    const mainService = TestBed.inject(MainService);
    const modalSpy = spyOn(mainService, 'modalError');

    component = createComponent();

    const initReq = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    initReq.flush(makeListResponse(1, 10, 0));

    component.newEmployee();

    expect(component.showCreate()).toBeFalse();
    httpMock.expectNone((r) => r.url === listUrl);
    httpMock.expectNone((r) => r.url === `${listUrl}/full`);
    expect(modalSpy).toHaveBeenCalledTimes(1);
    expect(modalSpy.calls.mostRecent().args[0].errorMsg).toBe(
      'No tienes permiso para realizar esta operación',
    );
  });

  it('openTransfer() sin permiso de transferencia no abre la UI ni llama al servicio y avisa (R4.6)', () => {
    const noPermsUserServiceMock: Partial<UserService> = {
      profile: signal<User | null>({ companyId: COMPANY_ID } as User),
      hasPermission: () => signal(false),
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UserService, useValue: noPermsUserServiceMock },
        provideActiveCompany(COMPANY_ID),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    const mainService = TestBed.inject(MainService);
    const modalSpy = spyOn(mainService, 'modalError');

    component = createComponent();

    const initReq = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    initReq.flush(makeListResponse(1, 10, 0));

    component.openTransfer(makeEmployee(10));

    expect(component.showTransfer()).toBeFalse();
    expect(component.selectedEmployee()).toBeNull();
    httpMock.expectNone((r) => r.method === 'PUT' && r.url === listUrl);
    expect(modalSpy).toHaveBeenCalledTimes(1);
    expect(modalSpy.calls.mostRecent().args[0].errorMsg).toBe(
      'No tienes permiso para realizar esta operación',
    );
  });
});

describe('EmployeePage — smoke estructural y estados UI (Task 10.2)', () => {
  let fixture: ComponentFixture<EmployeePage>;
  let component: EmployeePage;
  let httpMock: HttpTestingController;

  const COMPANY_ID = 7;
  const listUrl = `${environment.baseUrl}/employee/${COMPANY_ID}`;

  const userServiceMock: Partial<UserService> = {
    profile: signal<User | null>({ companyId: COMPANY_ID } as User),
    hasPermission: () => signal(true),
  };

  const makeListResponse = (
    employees: Employee[] = [],
  ): EmployeeListResponse =>
    ({
      total: employees.length,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      employees,
    }) as EmployeeListResponse;

  const makeEmployee = (authId: number, isActive: boolean): Employee => ({
    authId,
    userName: `usuario${authId}`,
    document: `doc${authId}`,
    companyName: 'Compañía',
    firstName: 'Juan',
    lastName: 'Pérez',
    fullName: 'Juan Pérez',
    roleNames: 'Admin',
    isActive,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UserService, useValue: userServiceMock },
        provideActiveCompany(COMPANY_ID),
      ],
    });

    fixture = TestBed.createComponent(EmployeePage);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('R6.1: usa table-custom y no contiene elementos de tabla nativos (<table>/<tr>/<td>)', () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    req.flush(makeListResponse([makeEmployee(1, true)]));
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;

    expect(host.querySelector('table-custom')).not.toBeNull();

    expect(hasNativeOutsideCustom(host, 'table')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'tr')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'td')).toBeFalse();
  });

  it('R6.4: usa button-custom para las acciones, sin <button> ni <a> nativos', () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    req.flush(makeListResponse([makeEmployee(1, true)]));
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;

    expect(host.querySelectorAll('button-custom').length).toBeGreaterThan(0);

    expect(hasNativeOutsideCustom(host, 'button')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'a')).toBeFalse();
  });

  it('R5.8/R6.6: con una petición pendiente isLoading es true y spinner-custom es visible', () => {
    fixture.detectChanges();

    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === listUrl,
    );
    fixture.detectChanges();

    expect(component.isLoading()).toBeTrue();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('spinner-custom')).not.toBeNull();

    req.flush(makeListResponse([]));
    fixture.detectChanges();

    expect(component.isLoading()).toBeFalse();
    expect(host.querySelector('spinner-custom')).toBeNull();
  });
});

describe('BadgeCustom — estados de isActive (R6.5)', () => {

  it('R6.5: muestra estados visuales distintos para activo (true) e inactivo (false)', () => {
    const fixtureBadge = TestBed.configureTestingModule({
      imports: [BadgeCustom],
    }).createComponent(BadgeCustom);

    const badge = fixtureBadge.componentInstance;

    fixtureBadge.componentRef.setInput('value', true);
    fixtureBadge.componentRef.setInput('trueText', 'Activo');
    fixtureBadge.componentRef.setInput('falseText', 'Inactivo');
    fixtureBadge.detectChanges();

    const activeColor = badge.color();
    const activeText = badge.text();

    fixtureBadge.componentRef.setInput('value', false);
    fixtureBadge.detectChanges();

    const inactiveColor = badge.color();
    const inactiveText = badge.text();

    expect(activeColor).not.toBe(inactiveColor);
    expect(activeText).toBe('Activo');
    expect(inactiveText).toBe('Inactivo');
  });
});

function hasNativeOutsideCustom(host: HTMLElement, tag: string): boolean {
  const elements = Array.from(host.querySelectorAll(tag));
  return elements.some((el) => {
    let parent = el.parentElement;
    while (parent && parent !== host) {
      if (parent.tagName.toLowerCase().endsWith('-custom')) return false;
      parent = parent.parentElement;
    }
    return true;
  });
}

describe('EmployeePage — alta en un paso (roles asignables)', () => {
  let httpMock: HttpTestingController;
  let userService: UserService;
  let component: EmployeePage;
  let fixture: ComponentFixture<EmployeePage>;

  const rolesUrl = `${environment.baseUrl}/role`;

  const roleArb = fc.record({
    id: fc.integer({ min: 1, max: 10_000 }),
    name: fc.string({ minLength: 1, maxLength: 20 }),
    level: fc.integer({ min: 0, max: 10 }),
    description: fc.string({ maxLength: 30 }),
    isActive: fc.boolean(),
    isDelete: fc.boolean(),
    companyId: fc.option(fc.integer({ min: 1, max: 1000 }), { nil: null }),
    isSystem: fc.boolean(),
    editable: fc.boolean(),
  });

  const userLevelArb = fc.option(fc.integer({ min: 0, max: 10 }), { nil: null });

  const setupPage = (userLevel: number | null): void => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    userService = TestBed.inject(UserService);
    userService.permissions.set([{ module: 'employee', type: ['R', 'C'] }]);
    userService.userLevel.set(userLevel);
    fixture = TestBed.createComponent(EmployeePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  afterEach(() => {
    httpMock.verify();
  });

  it('Property 12: los roles mostrados son exactamente los que cumplen isRoleAssignable y quedan vacíos con nivel nulo', () => {
    fc.assert(
      fc.property(
        userLevelArb,
        fc.array(roleArb, { maxLength: 20 }),
        (userLevel, roles) => {
          setupPage(userLevel);

          component.newEmployee();

          httpMock
            .expectOne((r) => r.method === 'GET' && r.url === rolesUrl)
            .flush({ applications: roles });
          fixture.detectChanges();

          const expected = roles.filter((role) => userService.isRoleAssignable(role));
          expect(component.assignableRoles()).toEqual(expected);
          expect(fixture.nativeElement.querySelectorAll('.roles-item').length).toBe(
            expected.length,
          );
          if (userLevel == null) {
            expect(component.assignableRoles()).toEqual([]);
          }
          httpMock.verify();
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe('EmployeePage — alta con búsqueda por documento (ejemplos)', () => {
  const COMPANY_ID = 7;
  const DOCUMENT = '12345678';
  const listUrl = `${environment.baseUrl}/employee/${COMPANY_ID}`;
  const createUrl = `${environment.baseUrl}/employee/${COMPANY_ID}/full`;
  const documentUrl = `${environment.baseUrl}/user/document/${DOCUMENT}`;
  const rolesUrl = `${environment.baseUrl}/role`;

  let httpMock: HttpTestingController;
  let component: EmployeePage;
  let fixture: ComponentFixture<EmployeePage>;
  let userService: UserService;
  let mainService: MainService;

  const emptyList = {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    employees: [],
  };

  const role = (id: number, level: number) => ({
    id,
    name: `Rol ${id}`,
    level,
    description: '',
    isActive: true,
    isDelete: false,
    companyId: null,
    isSystem: false,
    editable: true,
  });

  const expectListReload = (): void => {
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === listUrl)
      .flush(emptyList);
  };

  const setupExamplePage = (grantedActions: string[], userLevel: number | null = 1): void => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    userService = TestBed.inject(UserService);
    mainService = TestBed.inject(MainService);
    userService.permissions.set([{ module: 'employee', type: grantedActions }]);
    userService.userLevel.set(userLevel);
    TestBed.inject(CompanyService).activeCompany.set({ id: COMPANY_ID } as Company);
    fixture = TestBed.createComponent(EmployeePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    expectListReload();
  };

  const openCreateModal = (roles: unknown[]): void => {
    component.newEmployee();
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === rolesUrl)
      .flush({ applications: roles });
    fixture.detectChanges();
  };

  const getForm = (): FormEmployee =>
    fixture.debugElement.query(By.directive(FormEmployee))
      .componentInstance as FormEmployee;

  const prepareNewUser = (roleIds: number[]): FormEmployee => {
    const form = getForm();
    form.getControl('documentType').setValue('CC');
    form.getControl('document').setValue(DOCUMENT);
    tick(400);
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === documentUrl)
      .flush({ msg: 'El usuario no existe' }, { status: 404, statusText: 'Not Found' });

    form.getControl('firstName').setValue('Juan');
    form.getControl('lastName').setValue('Perez');
    form.getControl('userName').setValue('jdoe');
    form.getControl('password').setValue('password123');
    form.onRolesChange(roleIds);
    return form;
  };

  afterEach(() => {
    httpMock.verify();
  });

  it('usuario nuevo: envía a /full, cierra el modal, muestra éxito y recarga', fakeAsync(() => {
    setupExamplePage(['R', 'C']);
    const successSpy = spyOn(mainService, 'successModal');
    openCreateModal([role(3, 5), role(4, 6)]);

    const form = prepareNewUser([3, 4]);
    form.onSubmit();

    const req = httpMock.expectOne((r) => r.method === 'POST' && r.url === createUrl);
    expect(req.request.body.document).toBe(DOCUMENT);
    expect(req.request.body.roleIds).toEqual([3, 4]);
    req.flush(
      { msg: 'ok', employeeAuthId: 99, userId: 50 },
      { status: 201, statusText: 'Created' },
    );

    expect(component.showCreate()).toBeFalse();
    expect(successSpy).toHaveBeenCalledOnceWith('Empleado creado correctamente');
    expectListReload();
  }));

  it('usuario existente: envía a /full con los datos del usuario encontrado, cierra el modal y recarga', fakeAsync(() => {
    setupExamplePage(['R', 'C']);
    const successSpy = spyOn(mainService, 'successModal');
    openCreateModal([role(3, 5), role(4, 6)]);

    const form = getForm();
    form.getControl('documentType').setValue('CC');
    form.getControl('document').setValue(DOCUMENT);
    tick(400);
    httpMock.expectOne((r) => r.method === 'GET' && r.url === documentUrl).flush({
      id: 77,
      documentType: 'CC',
      documentNumber: DOCUMENT,
      firstName: 'Ana',
      middleName: '',
      lastName: 'López',
      secondLastName: '',
    });

    form.getControl('userName').setValue('alopez');
    form.getControl('password').setValue('password123');
    form.onRolesChange([3, 4]);
    form.onSubmit();

    const req = httpMock.expectOne((r) => r.method === 'POST' && r.url === createUrl);
    expect(req.request.body.document).toBe(DOCUMENT);
    expect(req.request.body.firstName).toBe('Ana');
    expect(req.request.body.lastName).toBe('López');
    req.flush(
      { msg: 'ok', employeeAuthId: 100, userId: 77 },
      { status: 201, statusText: 'Created' },
    );

    expect(component.showCreate()).toBeFalse();
    expect(successSpy).toHaveBeenCalledOnceWith('Empleado creado correctamente');
    expectListReload();
  }));

  it('error de creación: conserva el formulario y no cierra el modal (el error lo maneja el interceptor global)', fakeAsync(() => {
    setupExamplePage(['R', 'C']);
    openCreateModal([role(3, 5)]);

    const form = prepareNewUser([3]);
    form.onSubmit();

    httpMock
      .expectOne((r) => r.method === 'POST' && r.url === createUrl)
      .flush({ msg: 'El usuario ya existe' }, { status: 409, statusText: 'Conflict' });

    expect(component.showCreate()).toBeTrue();
    expect(form.form.getRawValue().document).toBe(DOCUMENT);
    expect(form.form.getRawValue().roleIds).toEqual([3]);
  }));

  it('sin roles asignables: confirmación deshabilitada y mensaje visible', () => {
    setupExamplePage(['R', 'C'], 5);
    openCreateModal([role(1, 1), role(2, 5)]);

    const form = fixture.debugElement.query(By.directive(FormEmployee))
      .componentInstance as FormEmployee;
    expect(component.assignableRoles()).toEqual([]);
    expect(form.isSubmitDisabled()).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain(
      'No hay roles disponibles para asignar',
    );
    httpMock.expectNone((r) => r.method === 'POST');
  });

  it('onCreateCancel cierra el modal y descarta los roles cargados', () => {
    setupExamplePage(['R', 'C']);
    openCreateModal([role(3, 5)]);

    component.onCreateCancel();

    expect(component.showCreate()).toBeFalse();
    expect(component.assignableRoles()).toEqual([]);
  });

  it('newEmployee() sin permiso employee:C no abre el modal y avisa', () => {
    setupExamplePage(['R']);
    const errorSpy = spyOn(mainService, 'errorModal');

    component.newEmployee();

    expect(component.canCreate()).toBeFalse();
    expect(component.showCreate()).toBeFalse();
    expect(errorSpy).toHaveBeenCalledTimes(1);
    httpMock.expectNone((r) => r.url === rolesUrl);
  });
});

describe('EmployeePage — asignación de roles y manejo de errores', () => {
  const COMPANY_ID = 7;
  const AUTH_ID = 10;
  const listUrl = `${environment.baseUrl}/employee/${COMPANY_ID}`;
  const rolesUrl = `${environment.baseUrl}/role`;
  const userRolesUrl = `${environment.baseUrl}/auth/${AUTH_ID}/roles`;

  let httpMock: HttpTestingController;
  let component: EmployeePage;
  let fixture: ComponentFixture<EmployeePage>;
  let mainService: MainService;
  let errorSpy: jasmine.Spy;
  let successSpy: jasmine.Spy;

  const emptyList = {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    employees: [],
  };

  const role = (id: number, level: number) => ({
    id,
    name: `Rol ${id}`,
    level,
    description: '',
    isActive: true,
    isDelete: false,
    companyId: null,
    isSystem: false,
    editable: true,
  });

  const employee: Employee = {
    authId: AUTH_ID,
    userName: 'usuario10',
    document: 'doc10',
    companyName: 'Compañía',
    firstName: 'Juan',
    lastName: 'Pérez',
    fullName: 'Juan Pérez',
    roleNames: 'Admin',
    isActive: true,
  };

  const setupPage = (): void => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [EmployeePage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
    mainService = TestBed.inject(MainService);
    const userService = TestBed.inject(UserService);
    userService.permissions.set([{ module: 'employee', type: ['R', 'U'] }]);
    userService.userLevel.set(1);
    TestBed.inject(CompanyService).activeCompany.set({ id: COMPANY_ID } as Company);
    errorSpy = spyOn(mainService, 'errorModal');
    successSpy = spyOn(mainService, 'successModal');
    fixture = TestBed.createComponent(EmployeePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    httpMock.expectOne((r) => r.method === 'GET' && r.url === listUrl).flush(emptyList);
  };

  const openWithCurrentRoles = (currentRoleIds: number[]): void => {
    component.openAssignRoles(employee);
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === rolesUrl)
      .flush({ applications: [role(3, 5), role(4, 6)] });
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === userRolesUrl)
      .flush({
        userId: AUTH_ID,
        roles: currentRoleIds.map((id) => ({ id, name: `Rol ${id}`, level: 5 })),
      });
  };

  beforeEach(setupPage);

  afterEach(() => {
    httpMock.verify();
  });

  it('la asignación exitosa (200) muestra éxito, no abre modal de error y recarga', () => {
    openWithCurrentRoles([3]);

    component.onAssignRolesChange([3, 4]);
    component.onAssignRoles();

    const req = httpMock.expectOne((r) => r.method === 'POST' && r.url === userRolesUrl);
    expect(req.request.body).toEqual({ roleIds: [3, 4] });
    req.flush({ msg: 'Roles actualizados correctamente', userId: AUTH_ID, roleIds: [3, 4] });

    expect(successSpy).toHaveBeenCalledOnceWith('Roles actualizados correctamente');
    expect(errorSpy).not.toHaveBeenCalled();
    expect(component.showAssignRoles()).toBeFalse();
    httpMock.expectOne((r) => r.method === 'GET' && r.url === listUrl).flush(emptyList);
  });

  it('si falla assignRoles no llama a errorModal ni cambia selectedRoleIds', () => {
    openWithCurrentRoles([3]);
    component.onAssignRolesChange([3, 4]);

    component.onAssignRoles();
    httpMock
      .expectOne((r) => r.method === 'POST' && r.url === userRolesUrl)
      .flush({ msg: 'No tiene permisos' }, { status: 403, statusText: 'Forbidden' });

    expect(errorSpy).not.toHaveBeenCalled();
    expect(successSpy).not.toHaveBeenCalled();
    expect(component.selectedRoleIds()).toEqual([3, 4]);
    expect(component.showAssignRoles()).toBeTrue();
    expect(component.isAssigning()).toBeFalse();
  });

  it('si falla getUserRoles no llama a errorModal ni cambia selectedRoleIds', () => {
    component.openAssignRoles(employee);
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === rolesUrl)
      .flush({ applications: [role(3, 5)] });
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === userRolesUrl)
      .flush({ msg: 'Usuario no encontrado' }, { status: 404, statusText: 'Not Found' });

    expect(errorSpy).not.toHaveBeenCalled();
    expect(component.selectedRoleIds()).toEqual([]);
  });
});
