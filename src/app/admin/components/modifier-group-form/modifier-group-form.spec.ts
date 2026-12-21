import { ComponentFixture, TestBed } from '@angular/core/testing';
import { buildModifierGroup } from '../../../shared/testing/build-modifier-group';
import { MODIFIER_GROUP_TEXTS } from '../../constants/modifier-group-texts.constant';
import { ModifierGroupFormValue } from '../../interfaces/modifier-group-form-value.interface';
import { ModifierGroup } from '../../interfaces/modifier-group.interface';
import { ModifierGroupForm } from './modifier-group-form';

describe('ModifierGroupForm', () => {
  let fixture: ComponentFixture<ModifierGroupForm>;
  let component: ModifierGroupForm;
  let submitted: ModifierGroupFormValue[];

  const element = () => fixture.nativeElement as HTMLElement;

  const render = (inputs: { group?: ModifierGroup | null; isSaving?: boolean; serverError?: string | null } = {}) => {
    fixture = TestBed.createComponent(ModifierGroupForm);
    component = fixture.componentInstance;
    Object.entries(inputs).forEach(([key, value]) => fixture.componentRef.setInput(key, value));
    submitted = [];
    component.submitted.subscribe(value => submitted.push(value));
    fixture.detectChanges();
  };

  beforeEach(() => TestBed.configureTestingModule({ imports: [ModifierGroupForm] }));

  it('muestra el modo creación sin grupo', () => {
    render();
    expect(element().textContent).toContain(MODIFIER_GROUP_TEXTS.newGroupTitle);
    expect(element().textContent).toContain(MODIFIER_GROUP_TEXTS.create);
  });

  it('precarga el nombre y el estado en modo edición', () => {
    render({ group: buildModifierGroup({ name: 'Salsas', isActive: false }) });
    expect(element().textContent).toContain(MODIFIER_GROUP_TEXTS.editGroupTitle);
    expect(component.form.getRawValue()).toEqual({ name: 'Salsas', isActive: false });
  });

  it('no emite con nombre vacío y muestra el error de validación', () => {
    render();
    component.onSubmit();
    fixture.detectChanges();
    expect(submitted).toEqual([]);
    expect(element().textContent).toContain('El nombre es requerido');
  });

  it('no emite con un nombre de más de 100 caracteres', () => {
    render();
    component.form.controls.name.setValue('a'.repeat(101));
    component.onSubmit();
    expect(submitted).toEqual([]);
  });

  it('emite el nombre sin espacios sobrantes y el estado', () => {
    render();
    component.form.patchValue({ name: '  Salsas  ', isActive: false });
    component.onSubmit();
    expect(submitted).toEqual([{ name: 'Salsas', isActive: false }]);
  });

  it('no emite mientras se está guardando y deshabilita el envío', () => {
    render({ isSaving: true });
    component.form.patchValue({ name: 'Salsas' });
    component.onSubmit();
    expect(submitted).toEqual([]);
    expect(element().querySelector('spinner-custom')).not.toBeNull();
  });

  it('muestra el error del servidor en el campo nombre', () => {
    render({ serverError: MODIFIER_GROUP_TEXTS.duplicateName });
    expect(element().textContent).toContain(MODIFIER_GROUP_TEXTS.duplicateName);
  });

  it('emite cancelled al pulsar Cancelar', () => {
    render();
    let cancelled = 0;
    component.cancelled.subscribe(() => cancelled++);
    const cancel = Array.from(element().querySelectorAll('button')).find(b => b.textContent?.includes(MODIFIER_GROUP_TEXTS.cancel));
    cancel!.click();
    expect(cancelled).toBe(1);
  });
});
