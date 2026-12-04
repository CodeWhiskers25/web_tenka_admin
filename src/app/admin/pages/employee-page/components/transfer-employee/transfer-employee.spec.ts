import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import * as fc from 'fast-check';

import { TransferEmployee } from './transfer-employee';
import { SelectOption } from '../../../../../shared/components/select-paginated-custom/select-paginated-custom';
import { Employee } from '../../../../interfaces/employee.interface';
import { MainService } from '../../../../../shared/services/main-service';
import { environment } from '../../../../../../environments/environment';

describe('TransferEmployee', () => {
  let fixture: ComponentFixture<TransferEmployee>;
  let component: TransferEmployee;
  let httpMock: HttpTestingController;
  let mainService: MainService;

  // `companyId` origen fijado en el beforeEach para instanciar el componente.
  const ORIGIN_COMPANY_ID = 1;

  // URL del endpoint PUT de transferencia (origen = ORIGIN_COMPANY_ID).
  const transferUrl = `${environment.baseUrl}/employee/${ORIGIN_COMPANY_ID}`;

  // Deja al componente en un estado válido para confirmar: empleado con authId > 0,
  // una compañía destino presente en opciones (≠ origen) y seleccionada.
  const prepareValidTransfer = (
    authId = 10,
    targetCompanyId = 2,
  ): void => {
    fixture.componentRef.setInput('employee', makeEmployee(authId));
    component.options.set([{ value: targetCompanyId, label: 'Destino' }]);
    component.form.controls.newCompanyId.setValue(targetCompanyId);
  };

  // Construye un `Employee` mínimo con el `authId` indicado; el resto de campos
  // no influye en `canConfirm` y se completa con valores neutros.
  const makeEmployee = (authId: number): Employee => ({
    authId,
    userName: 'empleado',
    document: 'doc12345',
    companyName: 'Compañía',
    firstName: 'Juan',
    lastName: 'Perez',
    fullName: 'Juan Perez',
    roleNames: 'Rol',
    isActive: true,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TransferEmployee],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });

    fixture = TestBed.createComponent(TransferEmployee);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    mainService = TestBed.inject(MainService);

    // `companyId` es input.required: se fija antes de detectChanges para poder
    // instanciar el componente. La carga inicial de compañías destino se dispara
    // en el constructor (loadBranches), por lo que resolvemos esa petición aquí.
    fixture.componentRef.setInput('companyId', ORIGIN_COMPANY_ID);
    fixture.detectChanges();

    // El constructor invoca getBranches para la primera página; la resolvemos con
    // una respuesta vacía para no dejar peticiones pendientes. Las opciones de las
    // pruebas se fijan luego directamente sobre el signal `options`.
    const branchesUrl = `${environment.baseUrl}/company/my_company/${ORIGIN_COMPANY_ID}/branches`;
    const req = httpMock.match((request) => request.url === branchesUrl);
    req.forEach((r) =>
      r.flush({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        hasNextPage: false,
        branches: [],
      }),
    );
  });

  afterEach(() => {
    // Garantiza que no quedan peticiones HTTP pendientes entre pruebas.
    httpMock.verify();
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
  });

  // Feature: employee-module, Property 9: Validez del diálogo de transferencia
  // Validates: Requirements 3.2, 3.3
  it('Property 9: la confirmación está habilitada si y solo si authId > 0, newCompanyId > 0, pertenece a opciones, ≠ companyId origen y sin transferencia en curso', () => {
    // Catálogo fijo de compañías destino disponibles para seleccionar.
    const AVAILABLE_IDS = [1, 2, 3, 4, 5];
    const buildOptions = (ids: number[]): SelectOption[] =>
      ids.map((id) => ({ value: id, label: `Compañía ${id}` }));

    // Generadores que cubren ambas direcciones del "si y solo si":
    // - authId: incluye 0 y negativos (deshabilita) además de positivos.
    // - newCompanyId: incluye 0, valores dentro y fuera del catálogo, y el origen.
    // - options: subconjunto arbitrario del catálogo (puede estar vacío).
    // - isSubmitting: alterna la transferencia en curso.
    const authIdArb = fc.integer({ min: -3, max: 5 });
    const newCompanyIdArb = fc.integer({ min: 0, max: 6 });
    const optionIdsArb = fc.subarray(AVAILABLE_IDS);
    const isSubmittingArb = fc.boolean();

    fc.assert(
      fc.property(
        authIdArb,
        newCompanyIdArb,
        optionIdsArb,
        isSubmittingArb,
        (authId, newCompanyId, optionIds, isSubmitting) => {
          // Estado del componente según la combinación generada.
          fixture.componentRef.setInput('employee', makeEmployee(authId));
          component.options.set(buildOptions(optionIds));
          component.form.controls.newCompanyId.setValue(newCompanyId);
          component.isSubmitting.set(isSubmitting);

          // Oráculo: la condición de habilitación definida por R3.2 y R3.3.
          const belongsToOptions = optionIds.includes(newCompanyId);
          const expected =
            authId > 0 &&
            newCompanyId > 0 &&
            belongsToOptions &&
            newCompanyId !== ORIGIN_COMPANY_ID &&
            !isSubmitting;

          expect(component.canConfirm()).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });

  // --- Tests de ejemplo (R3.3, R3.4, R3.5, R3.6) ---

  // R3.4: un 200 confirma la transferencia y el componente emite `transferred`
  // para que el padre cierre el diálogo, muestre el éxito y recargue la lista.
  it('emite `transferred` cuando la API responde 200 (R3.4)', () => {
    prepareValidTransfer(10, 2);
    const emitSpy = jasmine.createSpy('transferred');
    component.transferred.subscribe(emitSpy);

    component.onConfirm();

    // La petición PUT se envía al endpoint de transferencia con el cuerpo exacto.
    const req = httpMock.expectOne(transferUrl);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ authId: 10, newCompanyId: 2 });

    req.flush({ msg: 'Transferencia realizada' });

    // 200 → se emite `transferred` y no queda transferencia en curso.
    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(component.isSubmitting()).toBeFalse();
  });

  // R3.3: mientras la petición está en curso, la confirmación queda deshabilitada
  // y un segundo onConfirm no dispara una segunda petición (sin doble envío).
  it('deshabilita la confirmación mientras la petición está pendiente y evita el doble envío (R3.3)', () => {
    prepareValidTransfer(10, 2);

    // Antes de enviar la confirmación está habilitada.
    expect(component.canConfirm()).toBeTrue();

    component.onConfirm();

    // Con la petición en curso: isSubmitting activo y confirmación deshabilitada.
    expect(component.isSubmitting()).toBeTrue();
    expect(component.canConfirm()).toBeFalse();

    // Un segundo intento no debe generar otra petición (guardado por canConfirm).
    component.onConfirm();

    // Solo existe una petición pendiente; la resolvemos para no dejar residuos.
    const req = httpMock.expectOne(transferUrl);
    req.flush({ msg: 'Transferencia realizada' });

    httpMock.expectNone(transferUrl);
  });

  // R3.5: ante un 404 se muestra el mensaje específico, el diálogo permanece
  // abierto (no se emite `transferred`) y la Target_Company queda conservada.
  it('ante un 404 muestra el mensaje específico, mantiene el diálogo abierto y conserva el destino (R3.5)', () => {
    prepareValidTransfer(10, 2);
    const transferredSpy = jasmine.createSpy('transferred');
    component.transferred.subscribe(transferredSpy);
    const modalSpy = spyOn(mainService, 'modalError');

    component.onConfirm();

    const req = httpMock.expectOne(transferUrl);
    req.flush(
      { msg: 'No encontrado' },
      { status: 404, statusText: 'Not Found' },
    );

    // Mensaje de negocio específico del 404.
    expect(modalSpy).toHaveBeenCalledTimes(1);
    expect(modalSpy.calls.mostRecent().args[0].errorMsg).toBe(
      'El empleado no se encuentra registrado',
    );
    // Diálogo abierto: no se emite `transferred`.
    expect(transferredSpy).not.toHaveBeenCalled();
    // Target_Company conservada tras el error.
    expect(component.form.controls.newCompanyId.value).toBe(2);
    // La petición terminó: ya no hay transferencia en curso.
    expect(component.isSubmitting()).toBeFalse();
  });

  // R3.6: ante un estado distinto de 200/404 se muestra el mensaje genérico de
  // transferencia fallida y el diálogo permanece abierto (destino conservado).
  it('ante un error distinto de 404 muestra el mensaje genérico y mantiene el diálogo abierto (R3.6)', () => {
    prepareValidTransfer(10, 2);
    const transferredSpy = jasmine.createSpy('transferred');
    component.transferred.subscribe(transferredSpy);
    const modalSpy = spyOn(mainService, 'modalError');

    component.onConfirm();

    const req = httpMock.expectOne(transferUrl);
    req.flush(
      { msg: 'Error del servidor' },
      { status: 500, statusText: 'Server Error' },
    );

    // Mensaje genérico para cualquier error que no sea 404.
    expect(modalSpy).toHaveBeenCalledTimes(1);
    expect(modalSpy.calls.mostRecent().args[0].errorMsg).toBe(
      'No se pudo completar la transferencia',
    );
    expect(transferredSpy).not.toHaveBeenCalled();
    expect(component.form.controls.newCompanyId.value).toBe(2);
    expect(component.isSubmitting()).toBeFalse();
  });

  // R3.6: un fallo de red (sin estado HTTP) también produce el mensaje genérico
  // y mantiene el diálogo abierto.
  it('ante un error de red muestra el mensaje genérico y mantiene el diálogo abierto (R3.6)', fakeAsync(() => {
    prepareValidTransfer(10, 2);
    const transferredSpy = jasmine.createSpy('transferred');
    component.transferred.subscribe(transferredSpy);
    const modalSpy = spyOn(mainService, 'modalError');

    component.onConfirm();

    const req = httpMock.expectOne(transferUrl);
    req.error(new ProgressEvent('network error'));
    tick();

    expect(modalSpy).toHaveBeenCalledTimes(1);
    expect(modalSpy.calls.mostRecent().args[0].errorMsg).toBe(
      'No se pudo completar la transferencia',
    );
    expect(transferredSpy).not.toHaveBeenCalled();
    expect(component.form.controls.newCompanyId.value).toBe(2);
    expect(component.isSubmitting()).toBeFalse();
  }));
});

// =============================================================================
// Smoke tests estructurales del Transfer_Dialog (Task 10.2)
// Verifican que la selección de compañía destino usa select-paginated-custom y
// que las acciones usan button-custom, sin elementos nativos de formulario/botón
// prohibidos (R6.2, R6.4).
// =============================================================================
describe('TransferEmployee — smoke estructural (Task 10.2)', () => {
  let fixture: ComponentFixture<TransferEmployee>;
  let httpMock: HttpTestingController;
  let host: HTMLElement;

  const ORIGIN_COMPANY_ID = 1;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TransferEmployee],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });

    fixture = TestBed.createComponent(TransferEmployee);
    httpMock = TestBed.inject(HttpTestingController);

    fixture.componentRef.setInput('companyId', ORIGIN_COMPANY_ID);
    fixture.detectChanges();

    // Resolvemos la carga inicial de compañías destino para no dejar peticiones
    // pendientes (loadBranches se dispara en ngOnInit).
    const branchesUrl = `${environment.baseUrl}/company/my_company/${ORIGIN_COMPANY_ID}/branches`;
    httpMock
      .match((request) => request.url === branchesUrl)
      .forEach((r) =>
        r.flush({
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
          hasNextPage: false,
          branches: [],
        }),
      );

    host = fixture.nativeElement;
  });

  afterEach(() => {
    httpMock.verify();
  });

  // R6.2: la selección de compañía destino usa select-paginated-custom, sin
  // elementos nativos <input>/<textarea>/<select> en la plantilla propia.
  it('R6.2: usa select-paginated-custom y no contiene <input>/<textarea>/<select> nativos en su propia plantilla', () => {
    expect(host.querySelector('select-paginated-custom')).not.toBeNull();

    expect(hasNativeOutsideCustom(host, 'input')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'textarea')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'select')).toBeFalse();
  });

  // R6.4: las acciones (transferir, cancelar) usan button-custom, sin <button>
  // ni <a> nativos en la plantilla propia.
  it('R6.4: usa button-custom para las acciones, sin <button> ni <a> nativos en su propia plantilla', () => {
    expect(host.querySelectorAll('button-custom').length).toBeGreaterThan(0);
    expect(hasNativeOutsideCustom(host, 'button')).toBeFalse();
    expect(hasNativeOutsideCustom(host, 'a')).toBeFalse();
  });
});

/**
 * Indica si existe algún elemento nativo con el tag indicado que NO esté dentro
 * de un componente compartido `*-custom`. Los `*-custom` renderizan internamente
 * elementos nativos legítimos; R6.x solo prohíbe usarlos directamente en la
 * plantilla propia del módulo.
 */
function hasNativeOutsideCustom(host: HTMLElement, tag: string): boolean {
  const elements = Array.from(host.querySelectorAll(tag));
  return elements.some((el) => {
    let parent = el.parentElement;
    while (parent && parent !== host) {
      if (parent.tagName.toLowerCase().endsWith('-custom')) return false;
      parent = parent.parentElement;
    }
    return true;
  });
}
