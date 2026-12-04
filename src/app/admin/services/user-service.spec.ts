import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import * as fc from 'fast-check';

import { UserService } from './user-service';
import { environment } from '../../../environments/environment';
import { PermissionItem } from '../interfaces/permission-item.interface';
import { Role } from '../interfaces/role.interface';
import { Permission } from '../interfaces/permission.interface';

function makePermissionItem(moduleName: string, permissionType = 'CRUD'): PermissionItem {
  return { moduleName, permissionType };
}

function makeProfileResponse(
  rolesPermissions: PermissionItem[][] = [[makePermissionItem('inventory', 'CRUD')]],
  level: number | null = null
) {
  return {
    id: 1,
    userName: 'Whiskers',
    isActive: true,
    companyId: null,
    level,
    userInfo: {
      documentType: 'CC',
      documentNumber: '123456789',
      firstName: 'Goher',
      middleName: '',
      lastName: '',
      secondLastName: '',
      phone: null,
      address: null,
      birthDate: null,
    },
    roles: rolesPermissions.map((permissions) => ({ permissions })),
  };
}

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;
  const profileUrl = `${environment.baseUrl}/user/profile`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('debería crearse correctamente', () => {
    expect(service).toBeTruthy();
  });

  it('debería iniciar con profile en null', () => {
    expect(service.profile()).toBeNull();
  });

  it('debería iniciar con permissions vacío', () => {
    expect(service.permissions()).toEqual([]);
  });

  it('debería iniciar con isLoadingPermissions en false', () => {
    expect(service.isLoadingPermissions()).toBeFalse();
  });

  it('getProfile() debería llamar a GET /user/profile', () => {
    service.getProfile();
    const req = httpMock.expectOne(profileUrl);
    expect(req.request.method).toBe('GET');
    req.flush(makeProfileResponse());
  });

  it('getProfile() debería activar isLoadingPermissions antes de recibir respuesta', () => {
    service.getProfile();
    expect(service.isLoadingPermissions()).toBeTrue();
    httpMock.expectOne(profileUrl).flush(makeProfileResponse());
  });

  it('getProfile() exitoso debería mapear permisos de roles[0].permissions', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      makeProfileResponse([[makePermissionItem('inventory', 'CRUD')]])
    );

    const permissions = service.permissions();
    expect(permissions.length).toBe(1);
    expect(permissions[0].module).toBe('inventory');
    expect(permissions[0].type).toEqual(['C', 'R', 'U', 'D']);
  });

  it('getProfile() debería aplanar permisos de múltiples roles', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      makeProfileResponse([
        [makePermissionItem('inventory', 'CRUD')],
        [makePermissionItem('product', 'CR')],
      ])
    );

    expect(service.permissions().length).toBe(2);
    expect(service.permissions().map((p) => p.module)).toEqual(['inventory', 'product']);
  });

  it('getProfile() debería convertir permissionType string en array de caracteres', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      makeProfileResponse([[makePermissionItem('menu', 'CR')]])
    );

    expect(service.permissions()[0].type).toEqual(['C', 'R']);
  });

  it('getProfile() debería guardar el perfil en el signal profile', () => {
    const resp = makeProfileResponse();
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(resp);

    expect(service.profile()).toBeTruthy();
    expect((service.profile() as any)['firstName']).toBe('Goher');
  });

  it('getProfile() debería desactivar isLoadingPermissions tras éxito', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(makeProfileResponse());
    expect(service.isLoadingPermissions()).toBeFalse();
  });

  it('getProfile() con roles vacíos debería dejar permissions en []', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(makeProfileResponse([]));
    expect(service.permissions()).toEqual([]);
  });

  it('getProfile() con roles sin campo permissions debería dejar permissions en []', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush({ ...makeProfileResponse([]), roles: [{}] });
    expect(service.permissions()).toEqual([]);
  });

  it('getProfile() con error HTTP debería desactivar isLoadingPermissions', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' }
    );
    expect(service.isLoadingPermissions()).toBeFalse();
  });

  it('getProfile() con error HTTP no debería modificar permissions', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      { message: 'Server Error' },
      { status: 500, statusText: 'Internal Server Error' }
    );
    expect(service.permissions()).toEqual([]);
  });

  it('getProfile() con error HTTP no debería modificar profile', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      { message: 'Not Found' },
      { status: 404, statusText: 'Not Found' }
    );
    expect(service.profile()).toBeNull();
  });

  it('hasPermission() debería retornar true cuando el módulo tiene el permiso', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      makeProfileResponse([[makePermissionItem('inventory', 'CRUD')]])
    );

    expect(service.hasPermission('inventory', 'R')()).toBeTrue();
  });

  it('hasPermission() debería retornar false cuando el módulo no tiene el permiso', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      makeProfileResponse([[makePermissionItem('inventory', 'CR')]])
    );

    expect(service.hasPermission('inventory', 'D')()).toBeFalse();
  });

  it('hasPermission() debería retornar false cuando el módulo no existe', () => {
    service.getProfile();
    httpMock.expectOne(profileUrl).flush(
      makeProfileResponse([[makePermissionItem('inventory', 'CRUD')]])
    );

    expect(service.hasPermission('product', 'R')()).toBeFalse();
  });

  it('hasPermission() debería retornar false cuando permissions está vacío', () => {
    expect(service.hasPermission('inventory', 'R')()).toBeFalse();
  });

  const roleArb = fc.record<Role>({
    id: fc.integer({ min: 1, max: 10000 }),
    name: fc.string(),
    level: fc.integer({ min: -10, max: 200 }),
    description: fc.string(),
    isActive: fc.boolean(),
    isDelete: fc.boolean(),
    companyId: fc.option(fc.integer({ min: 1, max: 1000 }), { nil: null }),
    isSystem: fc.boolean(),
    editable: fc.boolean(),
  });

  // Feature: roles-and-permissions, Property 1
  // Validates: Requirements 7.1, 7.2
  it('userLevel() refleja el level recibido en el perfil, o null', () => {
    fc.assert(
      fc.property(fc.option(fc.integer({ min: -10, max: 200 }), { nil: null }), (level) => {
        service.getProfile();
        httpMock
          .expectOne(profileUrl)
          .flush(makeProfileResponse([[makePermissionItem('inventory', 'CRUD')]], level));

        expect(service.userLevel()).toBe(level);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: roles-and-permissions, Property 2
  // Validates: Requirements 7.3, 7.4, 7.5
  it('isRoleAssignable(role) ⟺ userLevel != null && role.level >= 2 && role.level > userLevel', () => {
    fc.assert(
      fc.property(
        fc.option(fc.integer({ min: -10, max: 200 }), { nil: null }),
        roleArb,
        (userLevel, role) => {
          service.userLevel.set(userLevel);

          const expected = userLevel != null && role.level >= 2 && role.level > userLevel;

          expect(service.isRoleAssignable(role)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });

  const moduleNames = ['inventory', 'product', 'menu', 'branch', 'category', 'employee'];
  const actions = ['C', 'R', 'U', 'D'];

  const permissionsArb = fc.uniqueArray(fc.constantFrom(...moduleNames), { maxLength: moduleNames.length })
    .chain((modules) =>
      fc.tuple(
        ...modules.map((module) =>
          fc.subarray(actions).map((type): Permission => ({ module, type })),
        ),
      ),
    );

  it('Feature: catalog-clone-to-branches, Property 5: Evaluación de permisos', () => {
    fc.assert(
      fc.property(
        permissionsArb,
        permissionsArb,
        fc.constantFrom(...moduleNames),
        fc.constantFrom(...actions),
        (initialPermissions, updatedPermissions, module, action) => {
          const expectedFor = (permissions: Permission[]) =>
            permissions.some((p) => p.module === module && p.type.includes(action));

          service.permissions.set(initialPermissions);
          const result = service.hasPermission(module, action);
          expect(result()).toBe(expectedFor(initialPermissions));

          service.permissions.set(updatedPermissions);
          expect(result()).toBe(expectedFor(updatedPermissions));
        },
      ),
      { numRuns: 100 },
    );
  });
});
