import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';

import { ChipCustom } from '../../../../../shared/components/chip-custom/chip-custom';
import { PERMISSION_TYPE_OPTIONS } from '../../../../constants/permission-type-options.constant';
import { ModuleApp } from '../../../../interfaces/module-app.interface';
import { ModuleCatalog } from '../../../../interfaces/module-catalog.interface';
import { Role } from '../../../../interfaces/role.interface';
import { ModuleCatalogService } from '../../../../services/module-catalog-service';
import { RolePermissionAssigner } from './role-permission-assigner';

const role: Role = {
  id: 1,
  name: 'Cajero',
  level: 1,
  description: 'Rol de caja',
  isActive: true,
  isDelete: false,
  companyId: 1,
  isSystem: false,
  editable: true,
};

const buildModule = (id: number, name: string): ModuleApp => ({
  id,
  appId: 10,
  name,
  description: name,
  isActive: true,
  isDelete: false,
});

const buildCatalog = (moduleNames: string[]): ModuleCatalog => ({
  applications: [
    { id: 10, name: 'Catálogo', description: 'Catálogo', isActive: true, isDelete: false },
  ],
  modules: moduleNames.map((name, index) => buildModule(index + 1, name)),
});

const ALL_MODULES = ['category', 'category_clone', 'product_clone', 'menu_clone'];
const CLONE_MODULES = ['category_clone', 'product_clone', 'menu_clone'];

describe('RolePermissionAssigner con módulos de clonado', () => {
  let fixture: ComponentFixture<RolePermissionAssigner>;

  const createComponent = (moduleNames: string[]) => {
    TestBed.configureTestingModule({
      imports: [RolePermissionAssigner],
      providers: [
        { provide: ModuleCatalogService, useValue: { load: () => of(buildCatalog(moduleNames)) } },
      ],
    });
    fixture = TestBed.createComponent(RolePermissionAssigner);
    fixture.componentRef.setInput('role', role);
    fixture.componentRef.setInput('permissions', []);
    fixture.detectChanges();
  };

  const chipTexts = (selector: string): string[] =>
    fixture.debugElement
      .queryAll(By.css(selector))
      .map((chip) => (chip.componentInstance as ChipCustom).text());

  const moduleChipTexts = (): string[] => chipTexts('.application-group > .chips-grid chip-custom');

  const typeChipTexts = (): string[] => chipTexts('.types-panel chip-custom');

  const openModule = (name: string): void => {
    const chip = fixture.debugElement
      .queryAll(By.css('.application-group > .chips-grid chip-custom'))
      .find((element) => (element.componentInstance as ChipCustom).text() === name)!;
    chip.nativeElement.querySelector('button').click();
    fixture.detectChanges();
  };

  CLONE_MODULES.forEach((moduleName) => {
    it(`ofrece solo "Crear (C)" para ${moduleName}`, () => {
      createComponent(ALL_MODULES);

      openModule(moduleName);

      expect(typeChipTexts()).toEqual(['Crear (C)']);
    });
  });

  it('ofrece todas las acciones para un módulo que no es de clonado', () => {
    createComponent(ALL_MODULES);

    openModule('category');

    expect(typeChipTexts()).toEqual(PERMISSION_TYPE_OPTIONS.map((option) => option.label));
  });

  CLONE_MODULES.forEach((missingModule) => {
    it(`lista los demás módulos cuando falta ${missingModule}`, () => {
      const received = ALL_MODULES.filter((name) => name !== missingModule);
      createComponent(received);

      expect(moduleChipTexts()).toEqual(received);
      received
        .filter((name) => CLONE_MODULES.includes(name))
        .forEach((name) => {
          openModule(name);
          expect(typeChipTexts()).toEqual(['Crear (C)']);
        });
    });
  });

  it('lista solo los módulos de clonado recibidos cuando falta más de uno', () => {
    createComponent(['product_clone']);

    expect(moduleChipTexts()).toEqual(['product_clone']);
    openModule('product_clone');
    expect(typeChipTexts()).toEqual(['Crear (C)']);
  });
});
