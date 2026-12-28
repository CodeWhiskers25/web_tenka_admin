import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaymentMethodForm } from './payment-method-form';
import { PaymentMethod } from '../../interfaces/payment-method.interface';

const existing: PaymentMethod = { id: 1, name: 'Efectivo', isGlobal: false, isActive: true };

describe('PaymentMethodForm', () => {
  let fixture: ComponentFixture<PaymentMethodForm>;
  let component: PaymentMethodForm;
  let submitted: jasmine.Spy;
  let cancelled: jasmine.Spy;

  const element = () => fixture.nativeElement as HTMLElement;

  const setup = (method: PaymentMethod | null = null) => {
    fixture = TestBed.createComponent(PaymentMethodForm);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('method', method);
    submitted = jasmine.createSpy('submitted');
    cancelled = jasmine.createSpy('cancelled');
    component.submitted.subscribe(submitted);
    component.cancelled.subscribe(cancelled);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PaymentMethodForm] }).compileComponents();
  });

  it('emite solo el nombre recortado al crear', () => {
    setup();
    component.nameControl.setValue('  Transferencia  ');
    component.onSubmit();
    expect(submitted).toHaveBeenCalledOnceWith({ name: 'Transferencia' });
  });

  it('muestra el error de nombre requerido y no emite con nombre vacío', () => {
    setup();
    component.nameControl.setValue('   ');
    component.onSubmit();
    fixture.detectChanges();
    expect(submitted).not.toHaveBeenCalled();
    expect(element().textContent).toContain('El nombre es requerido');
  });

  it('muestra el error de longitud y no emite con más de 100 caracteres', () => {
    setup();
    component.nameControl.setValue('a'.repeat(101));
    component.onSubmit();
    fixture.detectChanges();
    expect(submitted).not.toHaveBeenCalled();
    expect(element().textContent).toContain('El nombre no puede exceder 100 caracteres');
  });

  it('precarga el nombre y emite solo el campo modificado al editar', () => {
    setup(existing);
    expect(component.nameControl.value).toBe('Efectivo');
    component.nameControl.setValue('Caja');
    component.onSubmit();
    expect(submitted).toHaveBeenCalledOnceWith({ name: 'Caja' });
  });

  it('cierra sin emitir solicitud al editar sin cambios', () => {
    setup(existing);
    component.onSubmit();
    expect(submitted).not.toHaveBeenCalled();
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it('cierra sin emitir solicitud si el único cambio es espacio alrededor del nombre', () => {
    setup(existing);
    component.nameControl.setValue('  Efectivo ');
    component.onSubmit();
    expect(submitted).not.toHaveBeenCalled();
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it('muestra el error del servidor junto al campo nombre', () => {
    setup();
    fixture.componentRef.setInput('serverError', 'El método de pago ya existe');
    fixture.detectChanges();
    expect(element().textContent).toContain('El método de pago ya existe');
  });

  it('emite cancelled al cancelar', () => {
    setup();
    component.onCancel();
    expect(cancelled).toHaveBeenCalledTimes(1);
  });
});
