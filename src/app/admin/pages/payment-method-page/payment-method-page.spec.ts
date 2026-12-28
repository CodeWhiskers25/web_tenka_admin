import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { PaymentMethodPage } from './payment-method-page';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { buildPermissions } from '../../../shared/testing/build-permissions';
import { MainService } from '../../../shared/services/main-service';
import { PAYMENT_METHOD_PAGE_MESSAGES } from '../../constants/payment-method-page-messages.constant';
import { PaymentMethod } from '../../interfaces/payment-method.interface';
import { PaymentMethodService } from '../../services/payment-method-service';
import { UserService } from '../../services/user-service';

const ownMethod: PaymentMethod = { id: 1, name: 'Efectivo', isGlobal: false, isActive: true };
const globalMethod: PaymentMethod = { id: 2, name: 'Tarjeta', isGlobal: true, isActive: true };
const methods = [ownMethod, globalMethod];

const conflict = (msg: string) =>
  throwError(() => new HttpErrorResponse({ status: 409, error: [{ msg }] }));

describe('PaymentMethodPage', () => {
  let fixture: ComponentFixture<PaymentMethodPage>;
  let component: PaymentMethodPage;
  let service: Record<string, jasmine.Spy>;
  let mainService: MainService;

  const element = () => fixture.nativeElement as HTMLElement;

  const setup = (grants: Record<string, string[]> = { payment_method: ['C', 'R', 'U', 'D'] }) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    fixture = TestBed.createComponent(PaymentMethodPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    service = {
      getPaymentMethods: jasmine
        .createSpy('getPaymentMethods')
        .and.callFake(() => of({ paymentMethods: methods, total: methods.length })),
      createPaymentMethod: jasmine.createSpy('createPaymentMethod').and.returnValue(of(ownMethod)),
      updatePaymentMethod: jasmine.createSpy('updatePaymentMethod').and.returnValue(of({ message: 'ok' })),
      setPaymentMethodActive: jasmine.createSpy('setPaymentMethodActive').and.returnValue(of({ message: 'ok' })),
      deletePaymentMethod: jasmine.createSpy('deletePaymentMethod').and.returnValue(of({ message: 'ok' })),
    };
    await TestBed.configureTestingModule({
      imports: [PaymentMethodPage],
      providers: provideCatalogPageTesting([{ provide: PaymentMethodService, useValue: service }]),
    }).compileComponents();
    mainService = TestBed.inject(MainService);
    spyOn(mainService, 'errorModal');
    spyOn(mainService, 'modalError');
  });

  it('carga la primera página con la empresa activa y muestra los métodos', () => {
    setup();
    expect(service['getPaymentMethods']).toHaveBeenCalledTimes(1);
    expect(service['getPaymentMethods'].calls.mostRecent().args.slice(0, 3)).toEqual([1, 1, 25]);
    expect(component.data()).toEqual(methods);
    expect(element().textContent).toContain('Efectivo');
    expect(element().textContent).toContain('Tarjeta');
  });

  it('solicita la página y el tamaño elegidos al paginar', () => {
    setup();
    component.onPageChange({ page: 2, pageSize: 10 });
    expect(service['getPaymentMethods'].calls.mostRecent().args.slice(0, 3)).toEqual([1, 2, 10]);
  });

  it('reinicia a la página 1 al cambiar un filtro', () => {
    setup();
    component.onPageChange({ page: 3, pageSize: 25 });
    component.onFiltersChange();
    expect(component.page()).toBe(1);
    expect(service['getPaymentMethods'].calls.mostRecent().args[1]).toBe(1);
  });

  it('muestra el mensaje de lista vacía sin resultados', () => {
    service['getPaymentMethods'].and.returnValue(of({ paymentMethods: [], total: 0 }));
    setup();
    expect(component.isEmpty()).toBeTrue();
    expect(element().textContent).toContain(PAYMENT_METHOD_PAGE_MESSAGES.empty);
  });

  it('muestra el error de carga y no el mensaje de lista vacía', () => {
    service['getPaymentMethods'].and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    setup();
    expect(component.loadError()).toBe(PAYMENT_METHOD_PAGE_MESSAGES.loadError);
    expect(element().textContent).toContain(PAYMENT_METHOD_PAGE_MESSAGES.loadError);
    expect(element().textContent).not.toContain(PAYMENT_METHOD_PAGE_MESSAGES.empty);
  });

  it('crea un método, cierra el formulario y recarga el listado', () => {
    setup();
    component.newMethod();
    fixture.detectChanges();
    expect(element().textContent).toContain('Nuevo método de pago');
    component.onFormSubmitted({ name: 'Transferencia' });
    expect(service['createPaymentMethod']).toHaveBeenCalledWith(1, { name: 'Transferencia' });
    expect(component.showForm()).toBeFalse();
    expect(service['getPaymentMethods']).toHaveBeenCalledTimes(2);
  });

  it('con 409 al crear conserva el formulario abierto y muestra el mensaje del servidor', () => {
    service['createPaymentMethod'].and.callFake(() => conflict('El método de pago ya existe'));
    setup();
    component.newMethod();
    component.onFormSubmitted({ name: 'Efectivo' });
    fixture.detectChanges();
    expect(component.showForm()).toBeTrue();
    expect(component.formError()).toBe('El método de pago ya existe');
    expect(component.isSaving()).toBeFalse();
    expect(mainService.errorModal).not.toHaveBeenCalled();
    expect(element().textContent).toContain('El método de pago ya existe');
  });

  it('edita un método propio enviando el cuerpo recibido', () => {
    setup();
    component.editMethod(ownMethod);
    component.onFormSubmitted({ name: 'Caja' });
    expect(service['updatePaymentMethod']).toHaveBeenCalledWith(1, 1, { name: 'Caja' });
    expect(component.showForm()).toBeFalse();
  });

  it('pide confirmación antes de eliminar y no elimina al cancelar', () => {
    setup();
    component.requestDelete(ownMethod);
    fixture.detectChanges();
    expect(element().textContent).toContain(PAYMENT_METHOD_PAGE_MESSAGES.confirmDelete('Efectivo'));
    expect(service['deletePaymentMethod']).not.toHaveBeenCalled();
    component.cancelDelete();
    fixture.detectChanges();
    expect(component.methodToDelete()).toBeNull();
    expect(service['deletePaymentMethod']).not.toHaveBeenCalled();
  });

  it('elimina tras confirmar y recarga el listado', () => {
    setup();
    component.requestDelete(ownMethod);
    component.confirmDelete();
    expect(service['deletePaymentMethod']).toHaveBeenCalledOnceWith(1, 1);
    expect(component.methodToDelete()).toBeNull();
    expect(service['getPaymentMethods']).toHaveBeenCalledTimes(2);
  });

  it('no permite solicitar la eliminación de un método global', () => {
    setup();
    component.requestDelete(globalMethod);
    expect(component.methodToDelete()).toBeNull();
  });

  it('deshabilita el interruptor mientras la solicitud está en curso y bloquea solicitudes repetidas', () => {
    const pending = new Subject<{ message: string }>();
    service['setPaymentMethodActive'].and.returnValue(pending);
    setup();
    component.toggleActive(ownMethod, false);
    fixture.detectChanges();
    const switches = Array.from(element().querySelectorAll('switch-custom button')) as HTMLButtonElement[];
    expect(switches[0].disabled).toBeTrue();
    expect(switches[1].disabled).toBeFalse();
    component.toggleActive(ownMethod, false);
    expect(service['setPaymentMethodActive']).toHaveBeenCalledTimes(1);
    pending.next({ message: 'ok' });
    pending.complete();
    fixture.detectChanges();
    expect(component.togglingIds().size).toBe(0);
  });

  it('revierte el interruptor y muestra el error si el cambio falla', () => {
    service['setPaymentMethodActive'].and.callFake(() =>
      throwError(() => new HttpErrorResponse({ status: 500, error: [{ msg: 'Fallo interno' }] })),
    );
    setup();
    component.toggleActive(ownMethod, false);
    expect(component.displayedActive(ownMethod)).toBeTrue();
    expect(component.togglingIds().size).toBe(0);
    expect(mainService.errorModal).toHaveBeenCalledWith('Fallo interno');
  });

  it('avisa que el cambio es solo para la empresa activa al desactivar un global', () => {
    setup();
    component.toggleActive(globalMethod, false);
    expect(service['setPaymentMethodActive']).toHaveBeenCalledWith(1, 2, false);
    expect(mainService.modalError).toHaveBeenCalledWith(
      jasmine.objectContaining({
        errorMsg: PAYMENT_METHOD_PAGE_MESSAGES.globalDeactivated,
        alertType: 'WARNING',
        isOpenModal: true,
      }),
    );
  });

  it('no avisa al activar un global ni al desactivar uno propio', () => {
    setup();
    component.toggleActive(globalMethod, true);
    component.toggleActive(ownMethod, false);
    expect(mainService.modalError).not.toHaveBeenCalled();
  });

  describe('visibilidad por permisos', () => {
    it('con permisos completos muestra crear, interruptores, editar y eliminar solo en el método propio', () => {
      setup({ payment_method: ['C', 'R', 'U', 'D'] });
      expect(element().textContent).toContain('Nuevo método de pago');
      expect(element().querySelectorAll('switch-custom').length).toBe(2);
      expect(element().querySelectorAll('.icon-edit').length).toBe(1);
      expect(element().querySelectorAll('.icon-trash').length).toBe(1);
    });

    it('solo con R no muestra crear, interruptor ni acciones y deja el estado como insignia', () => {
      setup({ payment_method: ['R'] });
      expect(element().textContent).not.toContain('Nuevo método de pago');
      expect(element().querySelectorAll('switch-custom').length).toBe(0);
      expect(element().querySelectorAll('.icon-edit').length).toBe(0);
      expect(element().querySelectorAll('.icon-trash').length).toBe(0);
      expect(element().textContent).toContain('Activo');
    });

    it('con U sin D muestra editar pero no eliminar', () => {
      setup({ payment_method: ['R', 'U'] });
      expect(element().querySelectorAll('.icon-edit').length).toBe(1);
      expect(element().querySelectorAll('.icon-trash').length).toBe(0);
    });
  });
});
