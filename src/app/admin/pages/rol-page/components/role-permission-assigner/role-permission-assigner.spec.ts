import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Observable, of, Subject, throwError } from 'rxjs';

import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { ChipCustom } from '../../../../../shared/components/chip-custom/chip-custom';
import { ActiveApplication } from '../../../../interfaces/active-application.interface';
import { ModuleApp } from '../../../../interfaces/module-app.interface';
import { ModuleCatalog } from '../../../../interfaces/module-catalog.interface';
import { Role } from '../../../../interfaces/role.interface';
import { RolePermission } from '../../../../interfaces/role-permission.interface';
import { ModuleCatalogService } from '../../../../services/module-catalog-service';
import { RolePermissionAssigner } from './role-permission-assigner';

const buildRole = (): Role => ({
  id: 1,
  name: 'Cajero',
  level: 1,
  description: 'Rol de caja',
  isActive: true,
  isDelete: false,
  companyId: 1,
  isSystem: false,
  editable: true,
});

const buildApplication = (id: number, name: string): ActiveApplication => ({
  id,
  name,
  description: name,
  isActive: true,
  isDelete: false,
});

const buildModule = (id: number, appId: number, name: string): ModuleApp => ({
  id,
  appId,
  name,
  description: name,
  isActive: true,
  isDelete: false,
});

const buildPermission = (
  id: number,
  moduleId: number,
  permissionType: RolePermission['permissionType'],
  isSystem = false,
): RolePermission => ({
  id,
  roleId: 1,
  moduleId,
  permissionType,
  description: 'permiso',
  companyId: 1,
  isSystem,
  isActive: true,
  isDelete: false,
  roleName: 'Cajero',
  moduleName: null,
  companyName: null,
});

const catalog: ModuleCatalog = {
  applications: [buildApplication(10, 'Ventas'), buildApplication(20, 'Inventario')],
  modules: [
    buildModule(1, 10, 'Pedidos'),
    buildModule(2, 20, 'Productos'),
    buildModule(3, 99, 'Reportes'),
  ],
};

describe('RolePermissionAssigner', () => {
  let fixture: ComponentFixture<RolePermissionAssigner>;
  let host: HTMLElement;
  let loadSpy: jasmine.Spy<() => Observable<ModuleCatalog>>;

  const createComponent = (permissions: RolePermission[], load$: Observable<ModuleCatalog>) => {
    loadSpy = jasmine.createSpy('load').and.returnValue(load$);
    TestBed.configureTestingModule({
      imports: [RolePermissionAssigner],
      providers: [{ provide: ModuleCatalogService, useValue: { load: loadSpy } }],
    });
    fixture = TestBed.createComponent(RolePermissionAssigner);
    fixture.componentRef.setInput('role', buildRole());
    fixture.componentRef.setInput('permissions', permissions);
    fixture.detectChanges();
    host = fixture.nativeElement;
  };

  const getChips = (): ChipCustom[] =>
    fixture.debugElement.queryAll(By.directive(ChipCustom)).map((chip) => chip.componentInstance);

  const getChip = (text: string): ChipCustom =>
    getChips().find((chip) => chip.text() === text) as ChipCustom;

  const getChipElement = (text: string): HTMLElement =>
    fixture.debugElement
      .queryAll(By.directive(ChipCustom))
      .find((chip) => chip.componentInstance.text() === text)!.nativeElement;

  const getButton = (text: string): ButtonCustom =>
    fixture.debugElement
      .queryAll(By.directive(ButtonCustom))
      .map((button) => button.componentInstance as ButtonCustom)
      .find((button) => button.text() === text) as ButtonCustom;

  const clickChip = (text: string): void => {
    getChipElement(text).querySelector('button')!.click();
    fixture.detectChanges();
  };

  describe('con catálogo cargado', () => {
    beforeEach(() => createComponent([], of(catalog)));

    it('muestra el título con el nombre del rol', () => {
      expect(host.querySelector('h3')!.textContent).toContain('Asignar permisos a Cajero');
    });

    it('muestra "Sin permisos asignados" cuando no hay permisos', () => {
      expect(host.querySelector('.current-permissions')!.textContent).toContain('Permisos actuales');
      expect(host.querySelector('.current-permissions .value')!.textContent).toContain(
        'Sin permisos asignados',
      );
    });

    it('agrupa los módulos por aplicación e incluye "Otras aplicaciones"', () => {
      const groups = Array.from(host.querySelectorAll('.application-group')).map((group) => ({
        title: group.querySelector('h4')!.textContent!.trim(),
        chips: Array.from(group.querySelectorAll(':scope > .chips-grid chip-custom')).map((chip) =>
          chip.textContent!.trim(),
        ),
      }));

      expect(groups).toEqual([
        { title: 'Ventas', chips: ['Pedidos'] },
        { title: 'Inventario', chips: ['Productos'] },
        { title: 'Otras aplicaciones', chips: ['Reportes'] },
      ]);
    });

    it('carga el catálogo una sola vez', () => {
      expect(loadSpy).toHaveBeenCalledTimes(1);
    });

    it('no muestra spinner, error ni mensaje de vacío', () => {
      expect(host.querySelector('spinner-custom')).toBeNull();
      expect(host.querySelector('.error-message')).toBeNull();
      expect(host.querySelector('.empty-message')).toBeNull();
    });

    it('deshabilita Asignar mientras no haya cambios', () => {
      expect(getButton('Asignar').isDisabled()).toBeTrue();
    });

    it('emite cancelled al pulsar Cancelar sin enviar peticiones', () => {
      const onCancelled = jasmine.createSpy('onCancelled');
      const onAssigned = jasmine.createSpy('onAssigned');
      fixture.componentInstance.cancelled.subscribe(onCancelled);
      fixture.componentInstance.assigned.subscribe(onAssigned);
      loadSpy.calls.reset();

      host
        .querySelectorAll('button-custom')
        .forEach((element) => {
          if (element.textContent!.includes('Cancelar')) element.querySelector('button')!.click();
        });

      expect(onCancelled).toHaveBeenCalledTimes(1);
      expect(onAssigned).not.toHaveBeenCalled();
      expect(loadSpy).not.toHaveBeenCalled();
    });

    it('habilita Asignar y emite el cambio al seleccionar un tipo', () => {
      const onAssigned = jasmine.createSpy('onAssigned');
      fixture.componentInstance.assigned.subscribe(onAssigned);

      clickChip('Pedidos');
      clickChip('Leer (R)');

      expect(getButton('Asignar').isDisabled()).toBeFalse();
      fixture.componentInstance.submit();
      expect(onAssigned).toHaveBeenCalledTimes(1);
      expect(onAssigned.calls.mostRecent().args[0].toCreate.length).toBe(1);
    });
  });

  describe('con permisos existentes', () => {
    beforeEach(() =>
      createComponent(
        [
          buildPermission(1, 1, 'R'),
          buildPermission(2, 2, 'C'),
          buildPermission(3, 1, 'U', true),
        ],
        of(catalog),
      ),
    );

    it('resume los permisos actuales con aplicación y módulo', () => {
      const summary = host.querySelector('.current-permissions .value')!.textContent!;

      expect(summary).toContain('Ventas / 1 (R)');
      expect(summary).toContain('Inventario / 2 (C)');
    });

    it('preselecciona los permisos existentes', () => {
      clickChip('Pedidos');

      expect(getChip('Leer (R)').selected()).toBeTrue();
      expect(getChip('Actualizar (U)').selected()).toBeTrue();
      expect(getChip('Crear (C)').selected()).toBeFalse();
      expect(getChip('Eliminar (D)').selected()).toBeFalse();
    });

    it('marca los módulos con permisos como seleccionados', () => {
      expect(getChip('Pedidos').selected()).toBeTrue();
      expect(getChip('Productos').selected()).toBeTrue();
      expect(getChip('Reportes').selected()).toBeFalse();
    });

    it('muestra los chips de sistema seleccionados y deshabilitados', () => {
      clickChip('Pedidos');

      const systemChip = getChip('Actualizar (U)');
      expect(systemChip.selected()).toBeTrue();
      expect(systemChip.isDisabled()).toBeTrue();
      expect(getChipElement('Actualizar (U)').classList).toContain('chip-disabled');
      expect(getChip('Leer (R)').isDisabled()).toBeFalse();
    });

    it('no modifica un chip de sistema al hacer clic', () => {
      clickChip('Pedidos');
      clickChip('Actualizar (U)');

      expect(getChip('Actualizar (U)').selected()).toBeTrue();
      expect(getButton('Asignar').isDisabled()).toBeTrue();
    });
  });

  describe('estados del catálogo', () => {
    it('muestra el spinner mientras carga y deshabilita Asignar', () => {
      createComponent([], new Subject<ModuleCatalog>());

      expect(host.querySelector('spinner-custom')).not.toBeNull();
      expect(host.querySelector('.application-group')).toBeNull();
      expect(getButton('Asignar').isDisabled()).toBeTrue();
    });

    it('muestra el error y deshabilita Asignar cuando falla la carga', () => {
      createComponent(
        [],
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );

      expect(host.querySelector('.error-message')).not.toBeNull();
      expect(host.querySelector('spinner-custom')).toBeNull();
      expect(getButton('Asignar').isDisabled()).toBeTrue();
    });

    it('muestra el mensaje de vacío cuando no hay módulos', () => {
      createComponent([], of({ applications: [], modules: [] }));

      expect(host.querySelector('.empty-message')!.textContent).toContain(
        'No hay módulos disponibles para asignar',
      );
      expect(host.querySelector('.application-group')).toBeNull();
    });
  });
});
