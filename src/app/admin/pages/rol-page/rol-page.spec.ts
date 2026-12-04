import { computed, signal, Signal, WritableSignal } from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  flush,
  TestBed,
} from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import * as fc from 'fast-check';

import { httpErrorInterceptor } from '../../../shared/interceptors/http-error-interceptor';

import { RolPage } from './rol-page';
import { UserService } from '../../services/user-service';
import { CompanyService } from '../../services/company-service';
import { Company } from '../../interfaces/company.interface';
import { MainService } from '../../../shared/services/main-service';
import { Permission } from '../../interfaces/permission.interface';
import { Role } from '../../interfaces/role.interface';
import { RoleListResponse } from '../../interfaces/role-list-response.interface';
import { environment } from '../../../../environments/environment';

describe('RolPage', () => {
  let httpMock: HttpTestingController;
  const listUrl = `${environment.baseUrl}/role`;

  const makeUserServiceMock = (
    permissionsSignal: Signal<Permission[]>,
  ): Partial<UserService> => ({
    hasPermission: (module: string, permission: string) =>
      computed(() =>
        (permissionsSignal().find((p) => p.module === module)?.type ?? []).some(
          (t) => t.includes(permission),
        ),
      ),
  });

  const allPermissions: Permission[] = [
    { module: 'roles', type: ['C', 'R', 'U', 'D'] },
    { module: 'permissions', type: ['R'] },
  ];

  const makeListResponse = (
    page: number,
    limit: number,
    total: number,
    applications: Role[] = [],
  ): RoleListResponse => ({
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNextPage: page * limit < total,
    applications,
  });

  const makeRole = (id: number, level = 2): Role => ({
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

  const makeCompany = (id: number): Company => ({
    id,
    parentId: null,
    document: `doc-${id}`,
    name: `Empresa ${id}`,
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl: null,
    isActive: true,
  });

  const activeCompany: WritableSignal<Company | null> = signal<Company | null>(null);

  const setup = (
    permissions: Permission[] = allPermissions,
    company: Company | null = makeCompany(1),
  ) => {
    activeCompany.set(company);
    TestBed.configureTestingModule({
      imports: [RolPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: UserService,
          useValue: makeUserServiceMock(signal<Permission[]>(permissions)),
        },
        { provide: CompanyService, useValue: { activeCompany } },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
  };

  const createComponent = (): RolPage => {
    const fixture: ComponentFixture<RolPage> = TestBed.createComponent(RolPage);
    TestBed.tick();
    return fixture.componentInstance;
  };

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('should create', () => {
    setup();
    const component = createComponent();

    const req = httpMock.expectOne((r) => r.method === 'GET' && r.url === listUrl);
    req.flush(makeListResponse(1, 10, 0));

    expect(component).toBeTruthy();
  });

  it('Property: la paginación usa page = N conservando el limit vigente', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        fc.integer({ min: 1, max: 10_000 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (limit, total, pageSelector) => {
          setup();
          const component = createComponent();

          const initReq = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          initReq.flush(makeListResponse(1, limit, total));

          component.pageSize.set(limit);

          const totalPages = Math.max(1, Math.ceil(total / limit));
          const targetPage = Math.min(
            totalPages,
            Math.max(1, Math.floor(pageSelector * totalPages) + 1),
          );

          component.onPageChange({ page: targetPage, pageSize: limit });

          const pagedReq = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          expect(pagedReq.request.params.get('page')).toBe(String(targetPage));
          expect(pagedReq.request.params.get('limit')).toBe(String(limit));
          pagedReq.flush(makeListResponse(targetPage, limit, total));

          httpMock.verify();
          TestBed.resetTestingModule();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Property: un error de listado preserva data/total/page/limit', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        fc.integer({ min: 1, max: 500 }),
        fc.integer({ min: 400, max: 599 }),
        (limit, total, status) => {
          setup();
          const component = createComponent();

          const roles = [makeRole(1), makeRole(2)];
          const initReq = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          initReq.flush(makeListResponse(1, limit, total, roles));

          const prevData = component.data();
          const prevTotal = component.total();
          const prevPage = component.page();
          const prevLimit = component.pageSize();

          component.loadRoles(prevPage, prevLimit);

          const errReq = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          errReq.flush({ msg: 'fallo' }, { status, statusText: 'Error' });

          expect(component.data()).toEqual(prevData);
          expect(component.total()).toBe(prevTotal);
          expect(component.page()).toBe(prevPage);
          expect(component.pageSize()).toBe(prevLimit);

          httpMock.verify();
          TestBed.resetTestingModule();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Property: cada acción refleja el permiso roles:A y reacciona a cambios', () => {
    fc.assert(
      fc.property(
        fc.subarray(['C', 'R', 'U', 'D']),
        fc.subarray(['C', 'R', 'U', 'D']),
        (initialActions, nextActions) => {
          const permissionsSignal: WritableSignal<Permission[]> = signal<
            Permission[]
          >([{ module: 'roles', type: initialActions }]);
          activeCompany.set(makeCompany(1));

          TestBed.configureTestingModule({
            imports: [RolPage],
            providers: [
              provideHttpClient(),
              provideHttpClientTesting(),
              provideRouter([]),
              {
                provide: UserService,
                useValue: makeUserServiceMock(permissionsSignal),
              },
              { provide: CompanyService, useValue: { activeCompany } },
            ],
          });

          httpMock = TestBed.inject(HttpTestingController);
          const component = createComponent();
          const initReq = httpMock.expectOne(
            (r) => r.method === 'GET' && r.url === listUrl,
          );
          initReq.flush(makeListResponse(1, 10, 0));

          expect(component.canCreate()).toBe(initialActions.includes('C'));
          expect(component.canRead()).toBe(initialActions.includes('R'));
          expect(component.canUpdate()).toBe(initialActions.includes('U'));
          expect(component.canDelete()).toBe(initialActions.includes('D'));

          permissionsSignal.set([{ module: 'roles', type: nextActions }]);

          expect(component.canCreate()).toBe(nextActions.includes('C'));
          expect(component.canRead()).toBe(nextActions.includes('R'));
          expect(component.canUpdate()).toBe(nextActions.includes('U'));
          expect(component.canDelete()).toBe(nextActions.includes('D'));

          httpMock.verify();
          TestBed.resetTestingModule();
        },
      ),
      { numRuns: 100 },
    );
  });

  describe('ejemplos', () => {
    it('carga el listado y expone applications/total/page/limit', () => {
      setup();
      const component = createComponent();

      const roles = [makeRole(1), makeRole(2)];
      const req = httpMock.expectOne((r) => r.method === 'GET' && r.url === listUrl);
      req.flush(makeListResponse(1, 10, 2, roles));

      expect(component.data()).toEqual(roles);
      expect(component.total()).toBe(2);
      expect(component.page()).toBe(1);
      expect(component.pageSize()).toBe(10);
      expect(component.columns.map((c) => c.key)).toEqual([
        'name',
        'level',
        'description',
        'scope',
        'isActive',
      ]);
    });

    it('deja la lista vacía cuando applications está vacío', () => {
      setup();
      const component = createComponent();

      const req = httpMock.expectOne((r) => r.method === 'GET' && r.url === listUrl);
      req.flush(makeListResponse(1, 10, 0, []));

      expect(component.data()).toEqual([]);
      expect(component.total()).toBe(0);
    });

    it('crear con 201 cierra el modal y recarga la lista', () => {
      setup();
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 0));

      component.newRole();
      expect(component.showModal()).toBeTrue();

      component.onSavedCreate({ name: 'Nuevo', level: 2, description: 'desc' });

      const createReq = httpMock.expectOne(
        (r) => r.method === 'POST' && r.url === listUrl,
      );
      createReq.flush(makeRole(10));

      expect(component.showModal()).toBeFalse();

      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(10)]));
    });

    [400, 409].forEach((status) => {
      it(`crear con ${status} mantiene el modal abierto`, () => {
        setup();
        const component = createComponent();
        httpMock
          .expectOne((r) => r.method === 'GET' && r.url === listUrl)
          .flush(makeListResponse(1, 10, 0));

        component.newRole();
        component.onSavedCreate({ name: 'X', level: 2, description: 'd' });

        const createReq = httpMock.expectOne(
          (r) => r.method === 'POST' && r.url === listUrl,
        );
        createReq.flush(
          { msg: 'Nombre en uso' },
          { status, statusText: 'Error' },
        );

        expect(component.showModal()).toBeTrue();
      });
    });

    it('actualizar con 200 cierra el modal y recarga', () => {
      setup();
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(5)]));

      component.editRole(makeRole(5));
      expect(component.showModal()).toBeTrue();

      component.onSavedUpdate({ name: 'Editado' });

      const updateReq = httpMock.expectOne(
        (r) => r.method === 'PUT' && r.url === `${listUrl}/5`,
      );
      updateReq.flush(makeRole(5));

      expect(component.showModal()).toBeFalse();

      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(5)]));
    });

    [404, 409].forEach((status) => {
      it(`actualizar con ${status} mantiene el modal abierto`, () => {
        setup();
        const component = createComponent();
        httpMock
          .expectOne((r) => r.method === 'GET' && r.url === listUrl)
          .flush(makeListResponse(1, 10, 1, [makeRole(5)]));

        component.editRole(makeRole(5));
        component.onSavedUpdate({ name: 'Editado' });

        const updateReq = httpMock.expectOne(
          (r) => r.method === 'PUT' && r.url === `${listUrl}/5`,
        );
        updateReq.flush(
          { msg: 'Conflicto' },
          { status, statusText: 'Error' },
        );

        expect(component.showModal()).toBeTrue();
      });
    });

    it('eliminar pide confirmación y con 204 recarga la lista', () => {
      setup();
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(8)]));

      component.deleteRole(makeRole(8));
      expect(component.roleToDelete()?.id).toBe(8);

      component.onDeleteConfirmed();

      const deleteReq = httpMock.expectOne(
        (r) => r.method === 'DELETE' && r.url === `${listUrl}/8`,
      );
      deleteReq.flush(null, { status: 204, statusText: 'No Content' });

      expect(component.roleToDelete()).toBeNull();

      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 0));
    });

    it('cancelar la confirmación de borrado no envía DELETE', () => {
      setup();
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(8)]));

      component.deleteRole(makeRole(8));
      component.onDeleteCancelled();

      expect(component.roleToDelete()).toBeNull();
      httpMock.verify();
    });

    it('eliminar con 404 lo maneja el interceptor global sin recargar la lista', fakeAsync(() => {
      activeCompany.set(makeCompany(1));
      TestBed.configureTestingModule({
        imports: [RolPage],
        providers: [
          provideHttpClient(withInterceptors([httpErrorInterceptor])),
          provideHttpClientTesting(),
          provideRouter([]),
          {
            provide: UserService,
            useValue: makeUserServiceMock(signal<Permission[]>(allPermissions)),
          },
          { provide: CompanyService, useValue: { activeCompany } },
        ],
      });

      httpMock = TestBed.inject(HttpTestingController);
      const mainService = TestBed.inject(MainService);
      const modalErrorSpy = spyOn(mainService, 'modalError');
      const component = createComponent();

      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(8)]));

      component.deleteRole(makeRole(8));
      expect(component.roleToDelete()?.id).toBe(8);

      component.onDeleteConfirmed();
      expect(component.isDeleting()).toBeTrue();

      httpMock
        .expectOne((r) => r.method === 'DELETE' && r.url === `${listUrl}/8`)
        .flush({ msg: 'Rol no encontrado' }, { status: 404, statusText: 'Not Found' });

      const drainTimers = (): void => {
        try {
          flush();
        } catch {
          drainTimers();
        }
      };
      drainTimers();

      expect(component.isDeleting()).toBeFalse();
      expect(component.roleToDelete()?.id).toBe(8);
      expect(modalErrorSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ errorMsg: 'Rol no encontrado', alertType: 'ERROR' }),
      );
      httpMock.expectNone((r) => r.method === 'GET' && r.url === listUrl);
    }));

    it('canEditRow/canDeleteRow requieren permiso y role.editable', () => {
      setup();
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 0));

      const fixedRole: Role = { ...makeRole(1), editable: false };

      expect(component.canEditRow(makeRole(1))).toBeTrue();
      expect(component.canDeleteRow(makeRole(1))).toBeTrue();
      expect(component.canEditRow(fixedRole)).toBeFalse();
      expect(component.canDeleteRow(fixedRole)).toBeFalse();
      expect(component.rowActionTitle(fixedRole)).toBe(component.nonEditableReason);
      expect(component.rowActionTitle(makeRole(1))).toBe('');
    });

    it('editRole/deleteRole no actúan sobre roles no editables', () => {
      setup();
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 0));

      const fixedRole: Role = { ...makeRole(2), editable: false };

      component.editRole(fixedRole);
      expect(component.showModal()).toBeFalse();

      component.deleteRole(fixedRole);
      expect(component.roleToDelete()).toBeNull();
    });

    it('openPermissions fija permissionsRole y closePermissions lo limpia', () => {
      setup([
        { module: 'roles', type: ['R'] },
        { module: 'permissions', type: ['R'] },
      ]);
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(3)]));

      component.openPermissions(makeRole(3));
      expect(component.permissionsRole()?.id).toBe(3);

      component.closePermissions();
      expect(component.permissionsRole()).toBeNull();
    });

    it('openPermissions no actúa sin permiso permissions:R', () => {
      setup([{ module: 'roles', type: ['R'] }]);
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(3)]));

      expect(component.canReadPermissions()).toBeFalse();
      component.openPermissions(makeRole(3));
      expect(component.permissionsRole()).toBeNull();
    });

    it('newRole/editRole/deleteRole no actúan sin permiso', () => {
      setup([{ module: 'roles', type: ['R'] }]);
      const component = createComponent();
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(1, 10, 1, [makeRole(1)]));

      component.newRole();
      expect(component.showModal()).toBeFalse();

      component.editRole(makeRole(1));
      expect(component.showModal()).toBeFalse();

      component.deleteRole(makeRole(1));
      expect(component.roleToDelete()).toBeNull();
    });
  });

  describe('contexto de empresa', () => {
    const flushInitial = (page = 1) =>
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(page, 10, 50, [makeRole(1)]));

    it('al cambiar de empresa cierra los modales, vuelve a la página 1 y recarga', () => {
      setup();
      const component = createComponent();
      flushInitial();

      component.onPageChange({ page: 3, pageSize: 10 });
      httpMock
        .expectOne((r) => r.method === 'GET' && r.url === listUrl)
        .flush(makeListResponse(3, 10, 50, [makeRole(1)]));
      expect(component.page()).toBe(3);

      component.editRole(makeRole(1));
      component.openPermissions(makeRole(1));
      component.deleteRole(makeRole(1));
      expect(component.showModal()).toBeTrue();
      expect(component.permissionsRole()).not.toBeNull();
      expect(component.roleToDelete()).not.toBeNull();

      activeCompany.set(makeCompany(2));
      TestBed.tick();

      expect(component.showModal()).toBeFalse();
      expect(component.selectedRole()).toBeNull();
      expect(component.permissionsRole()).toBeNull();
      expect(component.roleToDelete()).toBeNull();
      expect(component.page()).toBe(1);

      const reloadReq = httpMock.expectOne(
        (r) => r.method === 'GET' && r.url === listUrl,
      );
      expect(reloadReq.request.params.get('page')).toBe('1');
      reloadReq.flush(makeListResponse(1, 10, 5, [makeRole(2)]));
      expect(component.data()).toEqual([makeRole(2)]);
    });

    it('no recarga si la empresa activa no cambia', () => {
      setup();
      createComponent();
      flushInitial();

      activeCompany.set({ ...makeCompany(1), name: 'Renombrada' });
      TestBed.tick();

      httpMock.expectNone((r) => r.method === 'GET' && r.url === listUrl);
    });

    it('sin empresa activa no carga roles y deshabilita "Nuevo rol"', () => {
      setup(allPermissions, null);
      const component = createComponent();
      TestBed.tick();

      httpMock.expectNone((r) => r.method === 'GET' && r.url === listUrl);
      expect(component.canCreate()).toBeTrue();
      expect(component.canCreateInCompany()).toBeFalse();

      component.newRole();
      expect(component.showModal()).toBeFalse();
    });

    it('al activarse una empresa habilita "Nuevo rol" y carga roles', () => {
      setup(allPermissions, null);
      const component = createComponent();
      TestBed.tick();

      activeCompany.set(makeCompany(7));
      TestBed.tick();

      flushInitial();
      expect(component.canCreateInCompany()).toBeTrue();
    });

    it('un error del servidor al crear conserva el formulario abierto', () => {
      setup();
      const component = createComponent();
      flushInitial();

      component.newRole();
      component.onSavedCreate({ name: 'X', level: 2, description: 'd' });
      httpMock
        .expectOne((r) => r.method === 'POST' && r.url === listUrl)
        .flush({ msg: 'fallo' }, { status: 500, statusText: 'Error' });

      expect(component.showModal()).toBeTrue();
      expect(component.isLoading()).toBeFalse();
      httpMock.expectNone((r) => r.method === 'GET' && r.url === listUrl);
    });

    it('un error del servidor al actualizar conserva el formulario abierto', () => {
      setup();
      const component = createComponent();
      flushInitial();

      component.editRole(makeRole(1));
      component.onSavedUpdate({ name: 'Y' });
      httpMock
        .expectOne((r) => r.method === 'PUT' && r.url === `${listUrl}/1`)
        .flush({ msg: 'fallo' }, { status: 500, statusText: 'Error' });

      expect(component.showModal()).toBeTrue();
      expect(component.selectedRole()?.id).toBe(1);
      expect(component.isLoading()).toBeFalse();
    });
  });
});
