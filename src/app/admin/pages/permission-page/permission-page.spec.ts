import { computed, signal, Signal, WritableSignal } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import * as fc from 'fast-check';

import { httpErrorInterceptor } from '../../../shared/interceptors/http-error-interceptor';

import { PermissionPage } from './permission-page';
import { UserService } from '../../services/user-service';
import { CompanyService } from '../../services/company-service';
import { MainService } from '../../../shared/services/main-service';
import { Permission } from '../../interfaces/permission.interface';
import { Role } from '../../interfaces/role.interface';
import { Employee } from '../../interfaces/employee.interface';
import { Company } from '../../interfaces/company.interface';
import { RoleListResponse } from '../../interfaces/role-list-response.interface';
import { EmployeeListResponse } from '../../interfaces/employee-list-response.type';
import { environment } from '../../../../environments/environment';

describe('PermissionPage', () => {
  let httpMock: HttpTestingController;

  const companyId = 7;
  const employeeUrl = `${environment.baseUrl}/employee/${companyId}`;
  const roleUrl = `${environment.baseUrl}/role`;
  const assignUrl = (authId: number) =>
    `${environment.baseUrl}/auth/${authId}/roles`;

  const activeCompany = signal<Company | null>({
    id: companyId,
    parentId: null,
    document: '123',
    name: 'Empresa',
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl: null,
    isActive: true,
  });

  const makeCompanyServiceMock = (): Partial<CompanyService> => ({
    activeCompany,
  });

  const makeUserServiceMock = (
    permissionsSignal: Signal<Permission[]>,
    userLevelSignal: Signal<number | null>,
  ): Partial<UserService> => ({
    userLevel: userLevelSignal as UserService['userLevel'],
    hasPermission: (module: string, permission: string) =>
      computed(() =>
        (permissionsSignal().find((p) => p.module === module)?.type ?? []).some(
          (t) => t.includes(permission),
        ),
      ),
    isRoleAssignable: (role: Role) => {
      const level = userLevelSignal();
      return level != null && role.level >= 2 && role.level > level;
    },
  });

  const allPermissions: Permission[] = [
    { module: 'permissions', type: ['C', 'R', 'U', 'D'] },
  ];

  const makeEmployee = (authId: number): Employee => ({
    authId,
    userName: `user${authId}`,
    document: `doc${authId}`,
    companyName: 'Empresa',
    firstName: 'Nombre',
    middleName: null,
    lastName: 'Apellido',
    secondLastName: null,
    fullName: `Nombre Apellido ${authId}`,
    roleNames: 'Rol A, Rol B',
    isActive: true,
  });

  const makeEmployeeResponse = (
    employees: Employee[],
    total = employees.length,
  ): EmployeeListResponse => ({
    total,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    employees,
  });

  const makeRole = (id: number, level: number): Role => ({
    id,
    name: `Rol ${id}`,
    level,
    description: `Descripción ${id}`,
    isActive: true,
    isDelete: false,
    companyId: null,
    isSystem: false,
    editable: true,
  });

  const makeRoleResponse = (applications: Role[]): RoleListResponse => ({
    total: applications.length,
    page: 1,
    limit: 100,
    totalPages: 1,
    hasNextPage: false,
    applications,
  });

  const flushUserSelection = (
    roles: Role[],
    currentRoleIds: number[] = [],
    authId = 1,
  ) => {
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === roleUrl)
      .flush(makeRoleResponse(roles));
    httpMock
      .expectOne((r) => r.method === 'GET' && r.url === assignUrl(authId))
      .flush({
        userId: authId,
        roles: roles
          .filter((role) => currentRoleIds.includes(role.id))
          .map(({ id, name, level }) => ({ id, name, level })),
      });
  };

  const setup = (
    permissions: Permission[] = allPermissions,
    userLevel: number | null = 2,
    useErrorInterceptor = false,
  ) => {
    TestBed.configureTestingModule({
      imports: [PermissionPage],
      providers: [
        useErrorInterceptor
          ? provideHttpClient(withInterceptors([httpErrorInterceptor]))
          : provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: UserService,
          useValue: makeUserServiceMock(
            signal<Permission[]>(permissions),
            signal<number | null>(userLevel),
          ),
        },
        { provide: CompanyService, useValue: makeCompanyServiceMock() },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
  };

  const createComponent = (): PermissionPage => {
    const fixture: ComponentFixture<PermissionPage> =
      TestBed.createComponent(PermissionPage);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  const flushInitialUsers = (employees: Employee[] = [makeEmployee(1)]) => {
    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url === employeeUrl,
    );
    req.flush(makeEmployeeResponse(employees));
  };

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('should create', () => {
    setup();
    const component = createComponent();
    flushInitialUsers();
    expect(component).toBeTruthy();
  });

  // Feature: roles-and-permissions, Property 9
  it('Property: assignableRoles solo contiene roles con level >= 2 y > userLevel', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        fc.array(
          fc.record({
            id: fc.integer({ min: 1, max: 10_000 }),
            level: fc.integer({ min: 0, max: 100 }),
          }),
          { minLength: 0, maxLength: 20 },
        ),
        (userLevel, rawRoles) => {
          setup(allPermissions, userLevel);
          const component = createComponent();
          flushInitialUsers();

          component.selectUser(1);

          const roles: Role[] = rawRoles.map((r, i) =>
            makeRole(r.id + i * 100_000, r.level),
          );
          flushUserSelection(roles);

          const offered = component.assignableRoles();
          offered.forEach((role) => {
            expect(role.level).toBeGreaterThanOrEqual(2);
            expect(role.level).toBeGreaterThan(userLevel);
          });

          httpMock.verify();
          TestBed.resetTestingModule();
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: roles-and-permissions, Property 10
  it('Property: isValidAssignment ⟺ no vacío, ≤50, enteros positivos y level válido', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 50 }),
        fc.array(fc.integer({ min: 1, max: 60 }), { minLength: 1, maxLength: 60 }),
        (userLevel, levels) => {
          setup(allPermissions, userLevel);
          const component = createComponent();
          flushInitialUsers();

          component.selectUser(1);

          const roles: Role[] = levels.map((level, i) => makeRole(i + 1, level));
          flushUserSelection(roles);

          const selectedIds = roles.map((r) => r.id);
          const set = new Set(selectedIds);
          component.selectedRoleIds.set(set);

          const expected =
            selectedIds.length > 0 &&
            selectedIds.length <= 50 &&
            selectedIds.every((id) => Number.isInteger(id) && id > 0) &&
            selectedIds.every((id) => {
              const role = roles.find((r) => r.id === id)!;
              return role.level >= 2 && role.level > userLevel;
            });

          expect(component.isValidAssignment()).toBe(expected);

          httpMock.verify();
          TestBed.resetTestingModule();
        },
      ),
      { numRuns: 100 },
    );
  });

  describe('ejemplos', () => {
    it('carga los usuarios de la compañía activa', () => {
      setup();
      const component = createComponent();

      const employees = [makeEmployee(1), makeEmployee(2)];
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === employeeUrl)
        .flush(makeEmployeeResponse(employees));

      expect(component.users()).toEqual(employees);
      expect(component.total()).toBe(2);
      expect(component.columns.map((c) => c.key)).toEqual([
        'userName',
        'fullName',
        'roleNames',
      ]);
    });

    it('seleccionar un usuario carga roles y filtra los asignables', () => {
      setup(allPermissions, 2);
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      expect(component.selectedAuthId()).toBe(1);

      const roles = [makeRole(1, 1), makeRole(2, 2), makeRole(3, 5)];
      flushUserSelection(roles);

      expect(component.roles().length).toBe(3);
      expect(component.assignableRoles().map((r) => r.id)).toEqual([3]);
    });

    it('asignar con 201 muestra éxito y recarga usuarios', () => {
      setup(allPermissions, 2);
      const mainService = TestBed.inject(MainService);
      const successSpy = spyOn(mainService, 'successModal');
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      flushUserSelection([makeRole(3, 5)]);

      component.toggleRole(3);
      expect(component.isValidAssignment()).toBeTrue();

      component.onAssign();

      const assignReq = httpMock.expectOne(
        (r) => r.method === 'POST' && r.url === assignUrl(1),
      );
      expect(assignReq.request.body).toEqual({ roleIds: [3] });
      assignReq.flush({ msg: 'ok', userId: 1, roleIds: [3] });

      expect(successSpy).toHaveBeenCalledWith('Roles actualizados correctamente');
      expect(component.selectedRoleIds().size).toBe(0);

      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === employeeUrl)
        .flush(makeEmployeeResponse([makeEmployee(1)]));
    });

    it('asignar con 400 conserva la selección y lo maneja el interceptor', fakeAsync(() => {
      setup(allPermissions, 2, true);
      const mainService = TestBed.inject(MainService);
      const modalErrorSpy = spyOn(mainService, 'modalError');
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      flushUserSelection([makeRole(3, 5)]);

      component.toggleRole(3);
      component.onAssign();

      httpMock
        .expectOne((r) => r.method === 'POST' && r.url === assignUrl(1))
        .flush({ msg: 'roleIds inválido' }, { status: 400, statusText: 'Bad Request' });

      try {
        flush();
      } catch {
        expect(true).toBeTrue();
      }

      expect(component.isAssigning()).toBeFalse();
      expect(component.selectedAuthId()).toBe(1);
      expect([...component.selectedRoleIds()]).toEqual([3]);
      expect(modalErrorSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ errorMsg: 'roleIds inválido', alertType: 'ERROR' }),
      );
    }));

    it('asignar con 404 lo maneja el interceptor global sin recargar', fakeAsync(() => {
      setup(allPermissions, 2, true);
      const mainService = TestBed.inject(MainService);
      const modalErrorSpy = spyOn(mainService, 'modalError');
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      flushUserSelection([makeRole(3, 5)]);

      component.toggleRole(3);
      component.onAssign();

      httpMock
        .expectOne((r) => r.method === 'POST' && r.url === assignUrl(1))
        .flush({ msg: 'Usuario no encontrado' }, { status: 404, statusText: 'Not Found' });

      try {
        flush();
      } catch {
        expect(true).toBeTrue();
      }

      expect(component.isAssigning()).toBeFalse();
      expect(modalErrorSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ errorMsg: 'Usuario no encontrado', alertType: 'ERROR' }),
      );
      httpMock.expectNone((r) => r.method === 'GET' && r.url === employeeUrl);
    }));

    it('una asignación en curso impide un segundo envío', () => {
      setup(allPermissions, 2);
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      flushUserSelection([makeRole(3, 5)]);

      component.toggleRole(3);
      component.onAssign();
      expect(component.isAssigning()).toBeTrue();

      const assignReq = httpMock.expectOne(
        (r) => r.method === 'POST' && r.url === assignUrl(1),
      );

      component.onAssign();
      httpMock.expectNone((r) => r.method === 'POST' && r.url === assignUrl(1));

      assignReq.flush({ msg: 'ok', userId: 1, roleIds: [3] });
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === employeeUrl)
        .flush(makeEmployeeResponse([makeEmployee(1)]));
    });

    it('sin permiso permissions:C no asigna roles', () => {
      setup([{ module: 'permissions', type: ['R'] }], 2);
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      flushUserSelection([makeRole(3, 5)]);

      component.toggleRole(3);
      expect(component.canAssign()).toBeFalse();

      component.onAssign();
      httpMock.expectNone((r) => r.method === 'POST' && r.url === assignUrl(1));
    });
  });

  describe('precarga y envío del conjunto completo', () => {
    const selectWithRoles = (
      roles: Role[],
      currentRoleIds: number[],
      userLevel = 2,
      permissions: Permission[] = allPermissions,
      useErrorInterceptor = false,
    ) => {
      setup(permissions, userLevel, useErrorInterceptor);
      const component = createComponent();
      flushInitialUsers();
      component.selectUser(1);
      flushUserSelection(roles, currentRoleIds);
      return component;
    };

    it('precarga los roles actuales del usuario', () => {
      const component = selectWithRoles(
        [makeRole(3, 5), makeRole(4, 6), makeRole(5, 7)],
        [3, 5],
      );

      expect([...component.selectedRoleIds()].sort()).toEqual([3, 5]);
      expect(component.isSelected(3)).toBeTrue();
      expect(component.isSelected(4)).toBeFalse();
    });

    it('descarta de la precarga los roles no asignables', () => {
      const component = selectWithRoles(
        [makeRole(1, 1), makeRole(2, 2), makeRole(3, 5)],
        [1, 2, 3],
      );

      expect([...component.selectedRoleIds()]).toEqual([3]);
    });

    it('descarta la respuesta tardía si cambió el usuario seleccionado', () => {
      setup(allPermissions, 2);
      const component = createComponent();
      flushInitialUsers([makeEmployee(1), makeEmployee(2)]);

      component.selectUser(1);
      const firstRoles = httpMock.expectOne(
        (r) => r.method === 'GET' && r.url === roleUrl,
      );
      const firstCurrent = httpMock.expectOne(
        (r) => r.method === 'GET' && r.url === assignUrl(1),
      );

      component.selectUser(2);
      flushUserSelection([makeRole(4, 6)], [4], 2);

      firstRoles.flush(makeRoleResponse([makeRole(3, 5)]));
      firstCurrent.flush({ userId: 1, roles: [{ id: 3, name: 'Rol 3', level: 5 }] });

      expect(component.selectedAuthId()).toBe(2);
      expect(component.roles().map((r) => r.id)).toEqual([4]);
      expect([...component.selectedRoleIds()]).toEqual([4]);
    });

    it('envía el conjunto completo en roleIds', () => {
      const component = selectWithRoles(
        [makeRole(3, 5), makeRole(4, 6), makeRole(5, 7)],
        [3, 4],
      );

      component.toggleRole(5);
      component.onAssign();

      const req = httpMock.expectOne(
        (r) => r.method === 'POST' && r.url === assignUrl(1),
      );
      expect([...req.request.body.roleIds].sort()).toEqual([3, 4, 5]);
      req.flush({ msg: 'ok', userId: 1, roleIds: [3, 4, 5] });
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === employeeUrl)
        .flush(makeEmployeeResponse([makeEmployee(1)]));
    });

    it('permite quitar solo un rol y envía los restantes', () => {
      const component = selectWithRoles(
        [makeRole(3, 5), makeRole(4, 6)],
        [3, 4],
      );

      component.toggleRole(3);
      component.onAssign();

      const req = httpMock.expectOne(
        (r) => r.method === 'POST' && r.url === assignUrl(1),
      );
      expect(req.request.body).toEqual({ roleIds: [4] });
      req.flush({ msg: 'ok', userId: 1, roleIds: [4] });
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === employeeUrl)
        .flush(makeEmployeeResponse([makeEmployee(1)]));
    });

    it('bloquea el envío cuando no queda ningún rol seleccionado', () => {
      const component = selectWithRoles([makeRole(3, 5)], [3]);

      component.toggleRole(3);

      expect(component.isValidAssignment()).toBeFalse();
      component.onAssign();
      httpMock.expectNone((r) => r.method === 'POST' && r.url === assignUrl(1));
    });

    it('si falla la carga de roles del usuario no abre un modal local y deja la selección vacía', () => {
      setup(allPermissions, 2);
      const mainService = TestBed.inject(MainService);
      const errorSpy = spyOn(mainService, 'errorModal');
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === roleUrl)
        .flush(makeRoleResponse([makeRole(3, 5)]));
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === assignUrl(1))
        .flush({ msg: 'Usuario no encontrado' }, { status: 404, statusText: 'Not Found' });

      expect(errorSpy).not.toHaveBeenCalled();
      expect(component.selectedRoleIds().size).toBe(0);
    });

    it('si falla getUserRoles con el interceptor muestra un único modal del interceptor', fakeAsync(() => {
      setup(allPermissions, 2, true);
      const mainService = TestBed.inject(MainService);
      const errorSpy = spyOn(mainService, 'errorModal');
      const modalErrorSpy = spyOn(mainService, 'modalError');
      const component = createComponent();
      flushInitialUsers();

      component.selectUser(1);
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === roleUrl)
        .flush(makeRoleResponse([makeRole(3, 5)]));
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === assignUrl(1))
        .flush({ msg: 'Usuario no encontrado' }, { status: 404, statusText: 'Not Found' });

      try {
        flush();
      } catch {
        expect(true).toBeTrue();
      }

      expect(errorSpy).not.toHaveBeenCalled();
      expect(modalErrorSpy).toHaveBeenCalledTimes(1);
      expect(component.selectedRoleIds().size).toBe(0);
    }));

    it('la asignación exitosa (200) no abre modal de error', () => {
      const component = selectWithRoles([makeRole(3, 5)], []);
      const errorSpy = spyOn(TestBed.inject(MainService), 'errorModal');
      const successSpy = spyOn(TestBed.inject(MainService), 'successModal');

      component.toggleRole(3);
      component.onAssign();

      httpMock
        .expectOne((r) => r.method === 'POST' && r.url === assignUrl(1))
        .flush({ msg: 'Roles actualizados correctamente', userId: 1, roleIds: [3] });
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === employeeUrl)
        .flush(makeEmployeeResponse([makeEmployee(1)]));

      expect(successSpy).toHaveBeenCalledOnceWith('Roles actualizados correctamente');
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('si falla assignRoles no llama a errorModal y conserva selectedRoleIds', () => {
      const component = selectWithRoles([makeRole(3, 5), makeRole(4, 6)], [3]);
      const errorSpy = spyOn(TestBed.inject(MainService), 'errorModal');
      const successSpy = spyOn(TestBed.inject(MainService), 'successModal');

      component.toggleRole(4);
      const before = [...component.selectedRoleIds()].sort();
      component.onAssign();

      httpMock
        .expectOne((r) => r.method === 'POST' && r.url === assignUrl(1))
        .flush({ msg: 'No tiene permisos' }, { status: 403, statusText: 'Forbidden' });

      expect(errorSpy).not.toHaveBeenCalled();
      expect(successSpy).not.toHaveBeenCalled();
      expect([...component.selectedRoleIds()].sort()).toEqual(before);
      expect(component.isAssigning()).toBeFalse();
    });
  });
});
