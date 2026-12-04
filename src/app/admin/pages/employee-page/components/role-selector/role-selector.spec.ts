import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoleSelector } from './role-selector';
import { Role } from '../../../../interfaces/role.interface';

describe('RoleSelector', () => {
  let fixture: ComponentFixture<RoleSelector>;
  let component: RoleSelector;

  const buildRole = (id: number): Role => ({
    id,
    name: `Rol ${id}`,
    level: 5,
    description: `Descripción ${id}`,
    isActive: true,
    isDelete: false,
    companyId: null,
    isSystem: false,
    editable: true,
  });

  const text = (): string => fixture.nativeElement.textContent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RoleSelector] });
    fixture = TestBed.createComponent(RoleSelector);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('roles', [buildRole(1), buildRole(2), buildRole(3)]);
    fixture.detectChanges();
  });

  it('selecciona y deselecciona roles actualizando el modelo', () => {
    component.setSelected(1, true);
    component.setSelected(2, true);
    expect(component.selected()).toEqual([1, 2]);
    expect(component.isSelected(1)).toBeTrue();

    component.setSelected(1, false);
    expect(component.selected()).toEqual([2]);
    expect(component.isSelected(1)).toBeFalse();
  });

  it('no duplica ids al marcar dos veces el mismo rol', () => {
    component.setSelected(1, true);
    component.setSelected(1, true);
    expect(component.selected()).toEqual([1]);
  });

  it('refleja en la vista los ids recibidos por el modelo', () => {
    fixture.componentRef.setInput('selected', [3]);
    fixture.detectChanges();
    expect(component.isSelected(3)).toBeTrue();
    expect(component.isSelected(1)).toBeFalse();
  });

  it('muestra un item por rol', () => {
    expect(fixture.nativeElement.querySelectorAll('.roles-item').length).toBe(3);
  });

  it('muestra el mensaje cuando no hay roles y no carga', () => {
    fixture.componentRef.setInput('roles', []);
    fixture.detectChanges();
    expect(text()).toContain('No hay roles disponibles para asignar');
  });

  it('muestra spinner y oculta el mensaje mientras carga', () => {
    fixture.componentRef.setInput('roles', []);
    fixture.componentRef.setInput('isLoading', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('spinner-custom')).not.toBeNull();
    expect(text()).not.toContain('No hay roles disponibles para asignar');
  });
});
