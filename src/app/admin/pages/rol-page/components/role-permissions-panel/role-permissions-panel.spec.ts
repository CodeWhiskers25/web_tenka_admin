import { computed } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { RolePermissionsPanel } from './role-permissions-panel';
import { of } from 'rxjs';
import { ModuleCatalogService } from '../../../../services/module-catalog-service';
import { UserService } from '../../../../services/user-service';
import { MainService } from '../../../../../shared/services/main-service';
import { ModuleCatalog } from '../../../../interfaces/module-catalog.interface';
import { Role } from '../../../../interfaces/role.interface';
import { RolePermission } from '../../../../interfaces/role-permission.interface';
import { Permission } from '../../../../interfaces/permission.interface';
import { environment } from '../../../../../../environments/environment';

describe('RolePermissionsPanel', () => {
  let httpMock: HttpTestingController;
  let fixture: ComponentFixture<RolePermissionsPanel>;
  let component: RolePermissionsPanel;

  const permissionsUrl = `${environment.baseUrl}/role/7/permission`;

  const catalog = {
    applications: [{ id: 5, name: 'Punto de venta' }],
    modules: [{ id: 1, name: 'Ventas', appId: 5 }],
  } as unknown as ModuleCatalog;

  const allPermissions: Permission[] = [{ module: 'permissions', type: ['C', 'R', 'U', 'D'] }];

  const makeRole = (editable = true): Role => ({
    id: 7,
    name: 'Cajero',
    level: 2,
    description: 'Rol',
    isActive: true,
    isDelete: false,
    companyId: 1,
    isSystem: false,
    editable,
  });

  const makePermission = (id: number, isSystem = false): RolePermission => ({
    id,
    roleId: 7,
    moduleId: 1,
    permissionType: 'R',
    description: `Permiso ${id}`,
    companyId: 1,
    isSystem,
    isActive: true,
    isDelete: false,
    roleName: null,
    moduleName: null,
    companyName: null,
  });

  const setup = (role: Role = makeRole(), permissions: Permission[] = allPermissions) => {
    TestBed.configureTestingModule({
      imports: [RolePermissionsPanel],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ModuleCatalogService, useValue: { load: () => of(catalog) } },
        {
          provide: UserService,
          useValue: {
            hasPermission: (module: string, action: string) =>
              computed(() =>
                (permissions.find((p) => p.module === module)?.type ?? []).includes(action),
              ),
          } as Partial<UserService>,
        },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RolePermissionsPanel);
    fixture.componentRef.setInput('role', role);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  const flushInitialList = (items: RolePermission[]) =>
    httpMock.expectOne((r) => r.method === 'GET' && r.url === permissionsUrl).flush(items);

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('carga los permisos del rol en el constructor', () => {
    setup();
    flushInitialList([makePermission(1), makePermission(2)]);

    expect(component.permissions().length).toBe(2);
    expect(component.isLoading()).toBeFalse();
  });

  it('eliminar pide confirmación y con éxito envía DELETE y recarga', () => {
    setup();
    const mainService = TestBed.inject(MainService);
    spyOn(mainService, 'successModal');
    flushInitialList([makePermission(5)]);

    component.deletePermission(makePermission(5));
    expect(component.toDelete()?.id).toBe(5);

    component.onDeleteConfirmed();
    httpMock
      .expectOne((r) => r.method === 'DELETE' && r.url === `${permissionsUrl}/5`)
      .flush(null, { status: 204, statusText: 'No Content' });

    expect(component.toDelete()).toBeNull();
    expect(mainService.successModal).toHaveBeenCalledWith('Permiso eliminado correctamente');
    flushInitialList([]);
  });

  it('cancelar la confirmación no envía DELETE', () => {
    setup();
    flushInitialList([makePermission(5)]);

    component.deletePermission(makePermission(5));
    component.onDeleteCancelled();

    expect(component.toDelete()).toBeNull();
    httpMock.expectNone((r) => r.method === 'DELETE');
  });

  it('respeta permisos y editable al habilitar acciones', () => {
    setup(makeRole(false));
    flushInitialList([]);

    expect(component.canAssign()).toBeFalse();
    component.startAssign();
    expect(component.mode()).toBe('list');
  });

  it('no permite editar ni eliminar permisos de sistema', () => {
    setup();
    flushInitialList([]);

    const system = makePermission(9, true);
    expect(component.canDeleteRow(system)).toBeFalse();
    component.deletePermission(system);
    expect(component.toDelete()).toBeNull();
  });

  describe('modo solo lectura', () => {
    const host = () => fixture.nativeElement as HTMLElement;
    const addButtons = () => host().querySelectorAll('.flex-none button-custom');
    const actionsHeader = () =>
      Array.from(host().querySelectorAll('th')).some((th) => th.textContent?.trim() === 'Acciones');
    const rowButtons = (row: number) =>
      host().querySelectorAll(`tbody tr:nth-child(${row}) td:last-child button-custom`);

    const render = (items: RolePermission[]) => {
      flushInitialList(items);
      fixture.detectChanges();
    };

    it('rol no editable: oculta alta y columna de acciones', () => {
      setup(makeRole(false));
      render([makePermission(1), makePermission(2)]);

      expect(addButtons().length).toBe(0);
      expect(actionsHeader()).toBeFalse();
      expect(host().querySelectorAll('tbody tr').length).toBe(2);
    });

    it('permiso de sistema en rol editable: sin acciones en su fila y con acciones en la normal', () => {
      setup();
      render([makePermission(1, true), makePermission(2)]);

      expect(addButtons().length).toBe(1);
      expect(actionsHeader()).toBeTrue();
      expect(rowButtons(1).length).toBe(0);
      expect(rowButtons(2).length).toBe(1);
    });

    it('rol editable con solo permisos de sistema: oculta la columna de acciones', () => {
      setup();
      render([makePermission(1, true)]);

      expect(addButtons().length).toBe(1);
      expect(actionsHeader()).toBeFalse();
    });

    it('rol editable con permiso normal: muestra alta, editar y eliminar', () => {
      setup();
      render([makePermission(1)]);

      expect(addButtons().length).toBe(1);
      expect(actionsHeader()).toBeTrue();
      expect(rowButtons(1).length).toBe(1);
    });
  });

  describe('asignación de permisos', () => {
    const changeSet = {
      toDelete: [4],
      toCreate: [{ moduleId: 1, permissionType: 'R' as const, description: 'x' }],
    };

    it('elimina antes de crear, vuelve al listado y muestra el modal', () => {
      setup();
      const mainService = TestBed.inject(MainService);
      spyOn(mainService, 'successModal');
      flushInitialList([makePermission(4)]);

      component.startAssign();
      expect(component.mode()).toBe('assign');
      component.onAssigned(changeSet);

      httpMock
        .expectOne((r) => r.method === 'DELETE' && r.url === `${permissionsUrl}/4`)
        .flush(null, { status: 204, statusText: 'No Content' });
      httpMock.expectOne((r) => r.method === 'POST' && r.url === permissionsUrl).flush(makePermission(8));

      expect(component.mode()).toBe('list');
      expect(mainService.successModal).toHaveBeenCalledWith('Permisos asignados correctamente');
      flushInitialList([makePermission(8)]);
    });

    it('ante un error recarga y permanece en modo asignación', () => {
      setup();
      flushInitialList([makePermission(4)]);

      component.startAssign();
      component.onAssigned(changeSet);
      httpMock
        .expectOne((r) => r.method === 'DELETE' && r.url === `${permissionsUrl}/4`)
        .flush({ msg: 'fallo' }, { status: 500, statusText: 'Server Error' });

      httpMock.expectNone((r) => r.method === 'POST');
      expect(component.mode()).toBe('assign');
      expect(component.isSaving()).toBeFalse();
      flushInitialList([makePermission(4)]);
    });

    it('ante un error conserva el asignador montado con su selección', () => {
      setup();
      flushInitialList([makePermission(4)]);

      component.startAssign();
      fixture.detectChanges();
      const assigner = fixture.nativeElement.querySelector('app-role-permission-assigner');
      expect(assigner).not.toBeNull();

      component.onAssigned(changeSet);
      httpMock
        .expectOne((r) => r.method === 'DELETE' && r.url === `${permissionsUrl}/4`)
        .flush({ msg: 'fallo' }, { status: 500, statusText: 'Server Error' });
      flushInitialList([makePermission(4)]);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('app-role-permission-assigner')).toBe(assigner);
    });

    it('con permiso C y rol editable muestra "Asignar permisos"', () => {
      setup();
      flushInitialList([]);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Asignar permisos');
    });

    it('sin permiso C oculta "Asignar permisos" y no entra en modo asignación', () => {
      setup(makeRole(), [{ module: 'permissions', type: ['R', 'D'] }]);
      flushInitialList([]);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).not.toContain('Asignar permisos');
      component.startAssign();
      expect(component.mode()).toBe('list');
    });

    it('con rol no editable oculta "Asignar permisos"', () => {
      setup(makeRole(false));
      flushInitialList([]);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).not.toContain('Asignar permisos');
    });
  });

  describe('columnas de módulo y empresa', () => {
    it('muestra la aplicación del módulo', () => {
      setup();
      flushInitialList([makePermission(1)]);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('Punto de venta');
    });

    it('muestra "--" cuando el módulo no tiene aplicación en el catálogo', () => {
      setup();
      flushInitialList([{ ...makePermission(1), moduleId: 99, moduleName: 'Otro' }]);
      fixture.detectChanges();

      const cells = fixture.nativeElement.querySelectorAll('tbody tr:nth-child(1) td');
      const texts = Array.from(cells).map((cell) => (cell as HTMLElement).textContent?.trim());
      expect(texts).toContain('--');
    });

    const rowText = (row: number) =>
      (fixture.nativeElement as HTMLElement)
        .querySelector(`tbody tr:nth-child(${row})`)
        ?.textContent?.replace(/\s+/g, ' ') ?? '';

    const render = (items: RolePermission[]) => {
      flushInitialList(items);
      fixture.detectChanges();
    };

    it('muestra moduleName cuando existe', () => {
      setup();
      render([{ ...makePermission(1), moduleId: 42, moduleName: 'Inventario' }]);

      expect(rowText(1)).toContain('Inventario');
      expect(rowText(1)).not.toContain('42');
    });

    it('muestra moduleId cuando moduleName es nulo o vacío', () => {
      setup();
      render([
        { ...makePermission(1), moduleId: 42, moduleName: null },
        { ...makePermission(2), moduleId: 43, moduleName: '   ' },
      ]);

      expect(rowText(1)).toContain('42');
      expect(rowText(2)).toContain('43');
    });

    it('muestra companyName cuando existe', () => {
      setup();
      render([{ ...makePermission(1), companyId: 1, companyName: 'Tenka SA' }]);

      expect(rowText(1)).toContain('Tenka SA');
      expect(rowText(1)).not.toContain('Todas las empresas');
    });

    it('muestra "Todas las empresas" sin companyName o sin companyId', () => {
      setup();
      render([
        { ...makePermission(1), companyId: 1, companyName: null },
        { ...makePermission(2), companyId: null, companyName: 'Tenka SA' },
      ]);

      expect(rowText(1)).toContain('Todas las empresas');
      expect(rowText(2)).toContain('Todas las empresas');
    });
  });

  it('sin permiso R del módulo permissions no se habilitan acciones', () => {
    setup(makeRole(), [{ module: 'permissions', type: ['R'] }]);
    flushInitialList([]);

    expect(component.canAssign()).toBeFalse();
    expect(component.canDeleteRow(makePermission(1))).toBeFalse();
  });
});
