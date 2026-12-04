import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as fc from 'fast-check';

import { FormRole } from './form-role';
import { RoleCreateRequest } from '../../../../interfaces/role-create-request.interface';
import { RoleUpdateRequest } from '../../../../interfaces/role-update-request.interface';
import { Role } from '../../../../interfaces/role.interface';
import { FormUtils } from '../../../../../shared/utils/form-utils';

describe('FormRole', () => {
  let fixture: ComponentFixture<FormRole>;
  let component: FormRole;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FormRole],
    });

    fixture = TestBed.createComponent(FormRole);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
  });

  it('Property 6: el formulario es válido si y solo si name no vacío ≤100, level entero en [0,100] y description no vacía ≤100', () => {
    const nameArb = fc.string({ minLength: 0, maxLength: 110 });
    const descriptionArb = fc.string({ minLength: 0, maxLength: 110 });
    const levelArb = fc.oneof(
      fc.constant<number | null>(null),
      fc.integer({ min: -10, max: 110 }),
    );

    fc.assert(
      fc.property(nameArb, levelArb, descriptionArb, (name, level, description) => {
        component.form.setValue({ name, level, description });

        const nameValid = name.length >= 1 && name.length <= 100;
        const descriptionValid = description.length >= 1 && description.length <= 100;
        const levelValid = level !== null && level >= 0 && level <= 100;

        const expectedValid = nameValid && levelValid && descriptionValid;

        expect(component.form.valid).toBe(expectedValid);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: roles-and-permissions, Property 7: Emisión según modo
  // Validates: Requirements 2.1, 3.1, 3.2
  it('Property 7: con role null emite savedCreate, con role set emite savedUpdate, y el cuerpo nunca incluye id/isActive/isDelete', () => {
    const nameArb = fc.string({ minLength: 1, maxLength: 100 });
    const descriptionArb = fc.string({ minLength: 1, maxLength: 100 });
    const levelArb = fc.integer({ min: 0, max: 100 });
    const roleArb = fc.record({
      id: fc.integer({ min: 1, max: 100000 }),
      name: nameArb,
      level: levelArb,
      description: descriptionArb,
      isActive: fc.boolean(),
      isDelete: fc.boolean(),
      companyId: fc.option(fc.integer({ min: 1, max: 1000 }), { nil: null }),
      isSystem: fc.boolean(),
      editable: fc.boolean(),
    });

    const forbiddenKeys = ['id', 'isActive', 'isDelete'];

    fc.assert(
      fc.property(
        fc.option(roleArb, { nil: null }),
        nameArb,
        levelArb,
        descriptionArb,
        (role, name, level, description) => {
          const localFixture = TestBed.createComponent(FormRole);
          const localComponent = localFixture.componentInstance;

          if (role) {
            localFixture.componentRef.setInput('role', role);
          }
          localFixture.detectChanges();

          let createBody: RoleCreateRequest | null = null;
          let updateBody: RoleUpdateRequest | null = null;
          localComponent.savedCreate.subscribe((body) => (createBody = body));
          localComponent.savedUpdate.subscribe((body) => (updateBody = body));

          localComponent.form.setValue({ name, level, description });
          localComponent.onSubmit();

          if (role) {
            expect(updateBody).not.toBeNull();
            expect(createBody).toBeNull();
          } else {
            expect(createBody).not.toBeNull();
            expect(updateBody).toBeNull();
          }

          const emitted = (role ? updateBody : createBody) as unknown as Record<string, unknown>;
          const keys = Object.keys(emitted);
          for (const forbidden of forbiddenKeys) {
            expect(keys).not.toContain(forbidden);
          }
          expect(keys.sort()).toEqual(['description', 'level', 'name']);

          localFixture.destroy();
        },
      ),
      { numRuns: 100 },
    );
  });

  describe('FormRole - ejemplos', () => {
    const buildRole = (): Role => ({
      id: 7,
      name: 'Administrador',
      level: 5,
      description: 'Rol con acceso total',
      isActive: true,
      isDelete: false,
      companyId: null,
      isSystem: false,
      editable: true,
    });

    it('en modo editar carga los datos del rol en el formulario tras detectChanges', () => {
      const localFixture = TestBed.createComponent(FormRole);
      const localComponent = localFixture.componentInstance;
      const role = buildRole();

      localFixture.componentRef.setInput('role', role);
      localFixture.detectChanges();

      expect(localComponent.form.value).toEqual({
        name: role.name,
        level: role.level,
        description: role.description,
      });

      localFixture.destroy();
    });

    it('en modo crear emite savedCreate con el cuerpo { name, level, description }', () => {
      const localFixture = TestBed.createComponent(FormRole);
      const localComponent = localFixture.componentInstance;
      localFixture.detectChanges();

      let createBody: RoleCreateRequest | null = null;
      let updateBody: RoleUpdateRequest | null = null;
      localComponent.savedCreate.subscribe((body) => (createBody = body));
      localComponent.savedUpdate.subscribe((body) => (updateBody = body));

      localComponent.form.setValue({ name: 'Mesero', level: 10, description: 'Atiende mesas' });
      localComponent.onSubmit();

      expect(updateBody).toBeNull();
      expect(createBody as RoleCreateRequest | null).toEqual({
        name: 'Mesero',
        level: 10,
        description: 'Atiende mesas',
      });

      localFixture.destroy();
    });

    it('en modo editar emite savedUpdate con el cuerpo { name, level, description }', () => {
      const localFixture = TestBed.createComponent(FormRole);
      const localComponent = localFixture.componentInstance;
      localFixture.componentRef.setInput('role', buildRole());
      localFixture.detectChanges();

      let createBody: RoleCreateRequest | null = null;
      let updateBody: RoleUpdateRequest | null = null;
      localComponent.savedCreate.subscribe((body) => (createBody = body));
      localComponent.savedUpdate.subscribe((body) => (updateBody = body));

      localComponent.form.setValue({ name: 'Supervisor', level: 4, description: 'Supervisa turnos' });
      localComponent.onSubmit();

      expect(createBody).toBeNull();
      expect(updateBody as RoleUpdateRequest | null).toEqual({
        name: 'Supervisor',
        level: 4,
        description: 'Supervisa turnos',
      });

      localFixture.destroy();
    });

    it('al cancelar emite cancelled', () => {
      const localFixture = TestBed.createComponent(FormRole);
      const localComponent = localFixture.componentInstance;
      localFixture.detectChanges();

      let cancelledEmitted = false;
      localComponent.cancelled.subscribe(() => (cancelledEmitted = true));

      localComponent.onCancel();

      expect(cancelledEmitted as boolean).toBe(true);

      localFixture.destroy();
    });

    it('muestra mensajes de validación en español vía FormUtils para campos requeridos', () => {
      component.form.setValue({ name: '', level: null, description: '' });

      const nameControl = component.getControl('name');
      const levelControl = component.getControl('level');
      const descriptionControl = component.getControl('description');

      expect(FormUtils.getTextError(nameControl.errors!)).toBe('Este campo es requerido');
      expect(FormUtils.getTextError(levelControl.errors!)).toBe('Este campo es requerido');
      expect(FormUtils.getTextError(descriptionControl.errors!)).toBe('Este campo es requerido');
    });

    it('muestra el mensaje de maxlength en español cuando name o description exceden 100 caracteres', () => {
      const tooLong = 'a'.repeat(101);
      component.form.setValue({ name: tooLong, level: 5, description: tooLong });

      const nameControl = component.getControl('name');
      const descriptionControl = component.getControl('description');

      expect(FormUtils.getTextError(nameControl.errors!)).toBe('Máximo de 100 caracteres');
      expect(FormUtils.getTextError(descriptionControl.errors!)).toBe('Máximo de 100 caracteres');
    });

    it('muestra el mensaje de min en español cuando level es menor a 0', () => {
      component.form.setValue({ name: 'Rol', level: -1, description: 'Descripción' });

      const levelControl = component.getControl('level');

      expect(FormUtils.getTextError(levelControl.errors!)).toBe('Valor mínimo de 0');
    });

    it('acepta level 0 y 100 como límites válidos', () => {
      component.form.setValue({ name: 'Rol', level: 0, description: 'Descripción' });
      expect(component.form.valid).toBe(true);

      component.form.setValue({ name: 'Rol', level: 100, description: 'Descripción' });
      expect(component.form.valid).toBe(true);
    });

    it('muestra el mensaje de entero en español cuando level no es entero', () => {
      component.form.setValue({ name: 'Rol', level: 1.5, description: 'Descripción' });

      const levelControl = component.getControl('level');

      expect(component.form.valid).toBe(false);
      expect(FormUtils.getTextError(levelControl.errors!)).toBe('Debe ser un número entero');
    });

    it('muestra el mensaje de max en español cuando level es mayor a 100', () => {
      component.form.setValue({ name: 'Rol', level: 101, description: 'Descripción' });

      const levelControl = component.getControl('level');

      expect(FormUtils.getTextError(levelControl.errors!)).toBe('Valor máximo de 100');
    });
  });
});
