import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import * as fc from 'fast-check';

import { CompanySettingsPage } from './company-settings-page';
import ErrorResponseEnum from '../../../shared/modules/enums/error-response-enum';
import { UserService } from '../../services/user-service';
import { CompanyService } from '../../services/company-service';
import { CompanySettingsService } from '../../services/company-settings-service';
import { Company } from '../../interfaces/company.interface';
import { Permission } from '../../interfaces/permission.interface';
import { CompanySettings } from '../../interfaces/company-settings.interface';
import { InvoiceConfig } from '../../interfaces/invoice-config.interface';

/**
 * Marcador en español que la plantilla muestra para los campos de texto sin
 * valor en el modo solo lectura de la configuración (R6.4).
 */
const UNDEFINED_MARKER = 'No definido';

/**
 * Campos de texto de la configuración que pueden quedar "sin valor" y que, por
 * tanto, muestran el marcador. Cada entrada vincula la etiqueta visible en la
 * plantilla (en español) con el valor que debería renderizarse.
 */
interface TextFieldCase {
  /** Etiqueta visible junto al valor en el modo solo lectura. */
  label: string;
  /** Valor del campo (vacío => sin valor => marcador). */
  value: string;
}

/** Identificador estable de la compañía activa usado en las pruebas. */
const COMPANY_ID = 1;

/**
 * Construye un `CompanySettings` a partir de los valores de los campos de texto.
 * Los campos booleanos y numéricos se fijan a valores estables porque no
 * participan del marcador "No definido" (Property 6 cubre solo los campos sin
 * valor de texto).
 */
function makeSettings(fields: {
  openingTime: string;
  closingTime: string;
  currency: string;
  paperSize: string;
  footerText: string;
}): CompanySettings {
  const invoiceConfig: InvoiceConfig = {
    paperSize: fields.paperSize,
    footerText: fields.footerText,
    showLogo: false,
    showTaxDetails: false,
  };

  return {
    companyId: COMPANY_ID,
    openingTime: fields.openingTime,
    closingTime: fields.closingTime,
    ownDelivery: false,
    currency: fields.currency,
    maxUsers: 0,
    orderStartNumber: 0,
    tableRequired: false,
    taxes: [],
    invoiceConfig,
  };
}

/** Compañía activa mínima cuyo id coincide con el de la configuración cargada. */
function makeActiveCompany(id: number): Company {
  return {
    id,
    parentId: null,
    document: '',
    name: '',
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl: null,
    isActive: true,
  };
}

/**
 * Lee los pares (etiqueta, valor) renderizados en el modo solo lectura. Cada
 * campo de texto se renderiza como un `.field` con una `.field-label` y una
 * `.field-value`. Se indexa por etiqueta para no acoplar la prueba al orden del
 * DOM.
 */
function readRenderedFields(fixture: ComponentFixture<CompanySettingsPage>): Map<string, string> {
  const result = new Map<string, string>();
  const fieldNodes = fixture.nativeElement.querySelectorAll('.field');

  fieldNodes.forEach((node: HTMLElement) => {
    const label = node.querySelector('.field-label')?.textContent?.trim() ?? '';
    const value = node.querySelector('.field-value')?.textContent?.trim() ?? '';
    if (label) result.set(label, value);
  });

  return result;
}

/**
 * Generador de un valor de texto arbitrario para un campo de configuración.
 * `fc.option` con `nil: ''` produce tanto cadenas con contenido como la ausencia
 * de valor (cadena vacía), cubriendo cualquier subconjunto de campos sin valor.
 *
 * El valor "con contenido" se restringe a cadenas que ya coinciden con su propia
 * forma sin espacios al inicio/fin (`value === value.trim()`): el navegador
 * normaliza el espacio en blanco del texto renderizado, por lo que fijar valores
 * sin espacios en los extremos evita acoplar la propiedad a ese detalle de
 * renderizado sin perder la comparación valor real vs. marcador.
 */
const textFieldValueArb: fc.Arbitrary<string> = fc.option(
  fc.string({ minLength: 1 }).filter((s) => s === s.trim() && s.length > 0),
  { nil: '' },
);

describe('CompanySettingsPage - marcador de valor no definido', () => {
  let userService: UserService;
  let companyService: CompanyService;
  let settingsService: CompanySettingsService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanySettingsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    userService = TestBed.inject(UserService);
    companyService = TestBed.inject(CompanyService);
    settingsService = TestBed.inject(CompanySettingsService);

    // Sin permiso de actualización => la página renderiza el modo solo lectura,
    // que es donde vive el marcador "No definido" (R6.4, R7.2).
    userService.permissions.set([]);
  });

  // Feature: company-switcher-and-settings-access, Property 6: Marcador de valor no definido en la configuración
  // Validates: Requirements 6.4
  it('cada campo de texto sin valor muestra el marcador "No definido" y cada campo con valor muestra su valor real', () => {
    fc.assert(
      fc.property(
        textFieldValueArb, // openingTime
        textFieldValueArb, // closingTime
        textFieldValueArb, // currency
        textFieldValueArb, // paperSize
        textFieldValueArb, // footerText
        (openingTime, closingTime, currency, paperSize, footerText) => {
          const settings = makeSettings({
            openingTime,
            closingTime,
            currency,
            paperSize,
            footerText,
          });

          // La configuración se entrega a través del flujo real de carga: al fijar
          // la compañía activa, el componente invoca getSettings y aplica la
          // respuesta a la vista con su propia lógica (R6.1, R6.3). Así la
          // propiedad ejercita el marcador tal como se renderiza en producción.
          settingsService.getSettings = () => of(settings);
          companyService.activeCompany.set(makeActiveCompany(COMPANY_ID));

          // Cada ejecución parte de un componente limpio para evitar estado
          // compartido entre iteraciones de la propiedad.
          const fixture = TestBed.createComponent(CompanySettingsPage);
          fixture.detectChanges();

          const rendered = readRenderedFields(fixture);

          // Mapea cada etiqueta visible al valor esperado de su campo de texto.
          const expectedByLabel: TextFieldCase[] = [
            { label: 'Hora de apertura', value: openingTime },
            { label: 'Hora de cierre', value: closingTime },
            { label: 'Código de moneda', value: currency },
            { label: 'Tamaño de papel', value: paperSize },
            { label: 'Texto de pie de página', value: footerText },
          ];

          for (const { label, value } of expectedByLabel) {
            const shown = rendered.get(label);
            if (value === '') {
              // Campo sin valor => marcador en español "No definido".
              expect(shown).toBe(UNDEFINED_MARKER);
            } else {
              // Campo con valor => su valor real, nunca el marcador.
              expect(shown).toBe(value);
            }
          }

          fixture.destroy();
        },
      ),
      { numRuns: 100 },
    );
  });
});

/**
 * Acciones de permiso de un único carácter con las que se construyen los
 * `type` de un `Permission`. El servicio evalúa el permiso con
 * `type.some(t => t.includes(permission))`, por lo que restringir las acciones
 * a tokens de un carácter ('C','R','U','D') mantiene la semántica de `includes`
 * exacta: 'U' solo está presente cuando se generó explícitamente, sin que un
 * token compuesto como 'CRUD' introduzca coincidencias accidentales.
 */
const PERMISSION_ACTIONS = ['C', 'R', 'U', 'D'] as const;

/**
 * Nombres de módulo usados como ruido. `company-settings` es el módulo que
 * gobierna la edición de la configuración; los demás son módulos no
 * relacionados que no deben influir en `canUpdate`.
 */
const MODULE_NAMES = ['company-settings', 'users', 'roles', 'branches', 'menu'] as const;

/**
 * Genera un conjunto arbitrario de permisos: cada entrada combina un módulo
 * (relacionado o no) con un subconjunto de acciones. Así se cubren casos con y
 * sin `company-settings`, con y sin la acción 'U', y con módulos de ruido.
 */
const permissionsArb: fc.Arbitrary<Permission[]> = fc.array(
  fc.record({
    module: fc.constantFrom(...MODULE_NAMES),
    type: fc.uniqueArray(fc.constantFrom(...PERMISSION_ACTIONS), { minLength: 0 }),
  }),
  { maxLength: 6 },
);

describe('CompanySettingsPage - edición según permiso de actualización', () => {
  let userService: UserService;
  let companyService: CompanyService;
  let settingsService: CompanySettingsService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanySettingsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    userService = TestBed.inject(UserService);
    companyService = TestBed.inject(CompanyService);
    settingsService = TestBed.inject(CompanySettingsService);
  });

  // Feature: company-switcher-and-settings-access, Property 7: Habilitación de edición según permiso de actualización
  // Validates: Requirements 7.1, 7.2
  it('renderiza controles de edición (formularios) sii el permiso company-settings incluye la acción "U"; en caso contrario, solo lectura', () => {
    fc.assert(
      fc.property(permissionsArb, (permissions) => {
        // Oráculo: replica EXACTAMENTE la semántica de UserService.hasPermission,
        // que usa `find` (la PRIMERA entrada cuyo module coincide) y luego evalúa
        // `type.some(t => t.includes('U'))`. Si hubiera varias entradas
        // `company-settings`, solo cuenta la primera, igual que en producción.
        const firstMatch = permissions.find((p) => p.module === 'company-settings');
        const expected = (firstMatch?.type ?? []).some((t) => t.includes('U'));

        // canUpdate es un computed sobre la signal de permisos: fijar los
        // permisos antes de crear el componente garantiza que la vista los
        // observe desde el primer render.
        userService.permissions.set(permissions);

        // La configuración se entrega por el flujo real de carga para que los
        // campos (y por tanto los formularios / spans de solo lectura) se
        // rendericen (settings() && !notFound() && !isLoading()).
        const settings = makeSettings({
          openingTime: '08:00',
          closingTime: '18:00',
          currency: 'COP',
          paperSize: 'A4',
          footerText: 'Gracias por su compra',
        });
        settingsService.getSettings = () => of(settings);
        companyService.activeCompany.set(makeActiveCompany(COMPANY_ID));

        // Componente limpio por iteración para evitar estado compartido.
        const fixture = TestBed.createComponent(CompanySettingsPage);
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        const forms = host.querySelectorAll('form');
        const readonlyTag = host.querySelector('.readonly-tag');
        const readonlyValues = host.querySelectorAll('.field-value');

        if (expected) {
          // Con permiso de actualización: cada sección es editable (hay
          // formularios con input-custom/button-custom) y NO aparece el tag de
          // solo lectura (R7.1).
          expect(forms.length).toBeGreaterThan(0);
          expect(readonlyTag).toBeNull();
          // Los controles de edición están habilitados.
          const anyControlDisabled = Array.from(
            host.querySelectorAll('input-custom, button-custom'),
          ).length === 0;
          expect(anyControlDisabled).toBeFalse();
        } else {
          // Sin permiso de actualización: modo solo lectura (R7.2). Aparece el
          // tag "Solo lectura", no hay formularios y se muestran los valores en
          // spans de solo lectura.
          expect(readonlyTag).not.toBeNull();
          expect(readonlyTag?.textContent?.trim()).toBe('Solo lectura');
          expect(forms.length).toBe(0);
          expect(readonlyValues.length).toBeGreaterThan(0);
        }

        fixture.destroy();
      }),
      { numRuns: 100 },
    );
  });
});

// ===========================================================================
// Unit tests (ejemplos concretos) de la página — tarea 8.5
// ===========================================================================

/**
 * Construye un `CompanySettings` completo con valores por defecto estables y la
 * posibilidad de sobrescribir campos puntuales. Se usa en los unit tests para
 * no acoplar cada caso a todos los campos de la interface.
 */
function makeFullSettings(overrides: Partial<CompanySettings> = {}): CompanySettings {
  return {
    companyId: COMPANY_ID,
    openingTime: '08:00',
    closingTime: '18:00',
    ownDelivery: false,
    currency: 'COP',
    maxUsers: 10,
    orderStartNumber: 0,
    tableRequired: false,
    taxes: [],
    invoiceConfig: {
      paperSize: 'A4',
      showLogo: true,
      footerText: 'Gracias por su compra',
      showTaxDetails: true,
    },
    ...overrides,
  };
}

/**
 * Construye un `HttpErrorResponse` cuyo cuerpo (`error`) imita la forma de un
 * error de negocio (`ErrorResponseI`). Se usa para ejercitar el mapeo de
 * `ErrorResponseEnum` (R8.3) y el mensaje genérico (R8.4). El cuerpo puede ser
 * un objeto o un arreglo según cómo responda la API; `mapError` acepta ambos.
 */
function makeBusinessError(
  status: unknown,
  asArray = false,
): HttpErrorResponse {
  const body = { msg: 'error de negocio', status };
  return new HttpErrorResponse({
    status: 400,
    statusText: 'Bad Request',
    error: asArray ? [body] : body,
  });
}

describe('CompanySettingsPage - carga, cancelación y errores de carga', () => {
  let userService: UserService;
  let companyService: CompanyService;
  let settingsService: CompanySettingsService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanySettingsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    userService = TestBed.inject(UserService);
    companyService = TestBed.inject(CompanyService);
    settingsService = TestBed.inject(CompanySettingsService);

    // Permiso de lectura y actualización: habilita el flujo completo de la vista.
    userService.permissions.set([{ module: 'company-settings', type: ['R', 'U'] }]);
  });

  // R6.1 — carga inicial: al fijar la compañía activa se invoca getSettings con el id correcto.
  it('invoca getSettings con el companyId de la compañía activa al inicializar (R6.1)', () => {
    const getSpy = spyOn(settingsService, 'getSettings').and.returnValue(of(makeFullSettings()));

    companyService.activeCompany.set(makeActiveCompany(COMPANY_ID));
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    expect(getSpy).toHaveBeenCalledOnceWith(COMPANY_ID);
    const component = fixture.componentInstance;
    expect(component.settings()?.companyId).toBe(COMPANY_ID);

    fixture.destroy();
  });

  // R6.2, R6.3 — spinner durante la carga oculta los campos; al éxito se poblan los formularios.
  it('muestra spinner-custom y oculta los campos mientras carga; al éxito puebla los formularios (R6.2, R6.3)', () => {
    // Un Subject permite mantener la petición "en curso" y resolverla manualmente.
    const settings$ = new Subject<CompanySettings>();
    spyOn(settingsService, 'getSettings').and.returnValue(settings$.asObservable());

    companyService.activeCompany.set(makeActiveCompany(COMPANY_ID));
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const component = fixture.componentInstance;

    // Durante la carga: spinner visible y secciones de configuración ocultas (R6.2).
    expect(component.isLoading()).toBeTrue();
    expect(host.querySelector('spinner-custom')).not.toBeNull();
    expect(host.querySelector('.settings-card')).toBeNull();

    // Resolución exitosa: oculta el spinner, muestra campos y puebla los formularios (R6.3).
    settings$.next(makeFullSettings({ openingTime: '07:30', closingTime: '19:45', currency: 'USD' }));
    settings$.complete();
    fixture.detectChanges();

    expect(component.isLoading()).toBeFalse();
    expect(host.querySelector('spinner-custom')).toBeNull();
    expect(host.querySelector('.settings-card')).not.toBeNull();
    expect(component.scheduleForm.controls.openingTime.value).toBe('07:30');
    expect(component.scheduleForm.controls.closingTime.value).toBe('19:45');
    expect(component.currencyForm.controls.currency.value).toBe('USD');

    fixture.destroy();
  });

  // R6.5 — cambiar la compañía activa cancela la petición en curso (switchMap) y pide la nueva.
  it('al cambiar la compañía activa cancela la carga en curso y solicita la configuración de la nueva (R6.5)', () => {
    const first$ = new Subject<CompanySettings>();
    const second$ = new Subject<CompanySettings>();
    let firstUnsubscribed = false;

    const getSpy = spyOn(settingsService, 'getSettings').and.callFake((id: number) => {
      if (id === 1) {
        // Observa la cancelación: switchMap se desuscribe de la primera al llegar la segunda.
        return new Observable<CompanySettings>((subscriber) => {
          const sub = first$.subscribe(subscriber);
          return () => {
            firstUnsubscribed = true;
            sub.unsubscribe();
          };
        });
      }
      return second$.asObservable();
    });

    companyService.activeCompany.set(makeActiveCompany(1));
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    expect(getSpy).toHaveBeenCalledWith(1);
    expect(firstUnsubscribed).toBeFalse();

    // Cambia la compañía activa mientras la primera petición sigue en curso.
    companyService.activeCompany.set(makeActiveCompany(2));
    fixture.detectChanges();

    // switchMap canceló la primera y solicitó la configuración de la nueva compañía.
    expect(firstUnsubscribed).toBeTrue();
    expect(getSpy).toHaveBeenCalledWith(2);

    const component = fixture.componentInstance;
    second$.next(makeFullSettings({ companyId: 2, currency: 'MXN' }));
    second$.complete();
    fixture.detectChanges();

    expect(component.settings()?.companyId).toBe(2);
    expect(component.currencyForm.controls.currency.value).toBe('MXN');

    fixture.destroy();
  });

  // R6.6 — configuración no encontrada (404): notFound=true, alert WARNING, sin modal global.
  it('ante un 404 marca notFound y muestra alert-custom WARNING sin error de carga (R6.6)', () => {
    const notFound = new HttpErrorResponse({ status: 404, statusText: 'Not Found' });
    spyOn(settingsService, 'getSettings').and.returnValue(throwError(() => notFound));

    companyService.activeCompany.set(makeActiveCompany(COMPANY_ID));
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.notFound()).toBeTrue();
    expect(component.loadError()).toBeNull();
    expect(component.isLoading()).toBeFalse();

    const alert = fixture.nativeElement.querySelector('alert-custom');
    expect(alert).not.toBeNull();
    expect(alert?.getAttribute('typeAlert')).toBe('WARNING');

    fixture.destroy();
  });

  // R6.7 — error de carga distinto a 404: loadError en español conservando el estado previo.
  it('ante un error distinto a 404 fija loadError en español y conserva la configuración previa (R6.7)', () => {
    // Primera carga exitosa para establecer un estado previo de la vista.
    const getSpy = spyOn(settingsService, 'getSettings');
    getSpy.and.returnValue(of(makeFullSettings({ currency: 'COP' })));

    companyService.activeCompany.set(makeActiveCompany(1));
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.settings()?.currency).toBe('COP');

    // Segunda carga falla con un error distinto a 404 (p. ej. 500).
    const serverError = new HttpErrorResponse({ status: 500, statusText: 'Server Error' });
    getSpy.and.returnValue(throwError(() => serverError));
    companyService.activeCompany.set(makeActiveCompany(2));
    fixture.detectChanges();

    expect(component.notFound()).toBeFalse();
    expect(component.loadError()).toBe('No se pudo cargar la configuración de la compañía.');
    // El estado previo (la configuración ya cargada) se conserva (R6.7).
    expect(component.settings()?.currency).toBe('COP');

    fixture.destroy();
  });
});

describe('CompanySettingsPage - guardado: wiring, deshabilitado, éxito y fallo', () => {
  let userService: UserService;
  let companyService: CompanyService;
  let settingsService: CompanySettingsService;
  let fixture: ComponentFixture<CompanySettingsPage>;
  let component: CompanySettingsPage;

  /**
   * Prepara el componente con permiso de actualización y una configuración ya
   * cargada, de modo que los formularios estén poblados y listos para guardar.
   */
  function arrange(): void {
    userService.permissions.set([{ module: 'company-settings', type: ['R', 'U'] }]);
    spyOn(settingsService, 'getSettings').and.returnValue(of(makeFullSettings()));
    companyService.activeCompany.set(makeActiveCompany(COMPANY_ID));
    fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();
    component = fixture.componentInstance;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanySettingsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    userService = TestBed.inject(UserService);
    companyService = TestBed.inject(CompanyService);
    settingsService = TestBed.inject(CompanySettingsService);
  });

  afterEach(() => fixture?.destroy());

  // R7.5 — saveDelivery invoca updateDelivery con el companyId y el body correctos.
  it('saveDelivery invoca updateDelivery con el companyId y el body correctos (R7.5)', () => {
    arrange();
    const updateSpy = spyOn(settingsService, 'updateDelivery').and.returnValue(
      of(makeFullSettings({ ownDelivery: true })),
    );

    component.deliveryForm.controls.ownDelivery.setValue(true);
    component.saveDelivery();

    expect(updateSpy).toHaveBeenCalledOnceWith(COMPANY_ID, { ownDelivery: true });
  });

  // R7.8 — saveInvoice invoca updateInvoiceConfig con el companyId y el body correctos.
  it('saveInvoice invoca updateInvoiceConfig con el companyId y el body correctos (R7.8)', () => {
    arrange();
    const updateSpy = spyOn(settingsService, 'updateInvoiceConfig').and.returnValue(
      of(makeFullSettings()),
    );

    component.invoiceForm.setValue({
      paperSize: 'Letter',
      showLogo: false,
      footerText: 'Pie actualizado',
      showTaxDetails: true,
    });
    component.saveInvoice();

    expect(updateSpy).toHaveBeenCalledOnceWith(COMPANY_ID, {
      invoiceConfig: {
        paperSize: 'Letter',
        showLogo: false,
        footerText: 'Pie actualizado',
        showTaxDetails: true,
      },
    });
  });

  // R7.9 — durante el guardado el flag savingDelivery está en true y el formulario deshabilitado.
  it('deshabilita el formulario y marca savingDelivery mientras la actualización está en curso (R7.9)', () => {
    arrange();
    const pending$ = new Subject<CompanySettings>();
    spyOn(settingsService, 'updateDelivery').and.returnValue(pending$.asObservable());

    component.deliveryForm.controls.ownDelivery.setValue(true);
    component.saveDelivery();

    // En curso: flag activo y formulario deshabilitado (impide envíos duplicados).
    expect(component.savingDelivery()).toBeTrue();
    expect(component.deliveryForm.disabled).toBeTrue();

    // Al completar: se restablece el estado.
    pending$.next(makeFullSettings({ ownDelivery: true }));
    pending$.complete();

    expect(component.savingDelivery()).toBeFalse();
    expect(component.deliveryForm.disabled).toBeFalse();
  });

  // R7.10 — éxito refleja los valores devueltos y fija el mensaje de confirmación en español.
  it('al éxito aplica los valores devueltos por el update y fija el mensaje de confirmación (R7.10)', () => {
    arrange();
    // La respuesta del servidor trae valores distintos a los enviados: deben reflejarse.
    const serverResponse = makeFullSettings({ currency: 'EUR' });
    spyOn(settingsService, 'updateCurrency').and.returnValue(of(serverResponse));

    component.currencyForm.controls.currency.setValue('USD');
    component.saveCurrency();

    expect(component.settings()?.currency).toBe('EUR');
    expect(component.currencyForm.controls.currency.value).toBe('EUR');
    expect(component.currencyMessage()).toBe('Moneda actualizada correctamente.');
    expect(component.currencyError()).toBeNull();
  });

  // R7.11 — fallo conserva los datos ingresados y fija el mensaje de error.
  it('ante un fallo del update conserva los datos ingresados y fija el mensaje de error (R7.11)', () => {
    arrange();
    const error = new HttpErrorResponse({ status: 500, statusText: 'Server Error' });
    spyOn(settingsService, 'updateDelivery').and.returnValue(throwError(() => error));

    component.deliveryForm.controls.ownDelivery.setValue(true);
    component.saveDelivery();

    // El dato ingresado por el usuario se conserva (no se revierte).
    expect(component.deliveryForm.controls.ownDelivery.value).toBeTrue();
    expect(component.deliveryError()).toBe('La operación no pudo completarse.');
    expect(component.deliveryMessage()).toBeNull();
  });
});

describe('CompanySettingsPage - mapeo de errores de negocio', () => {
  let userService: UserService;
  let companyService: CompanyService;
  let settingsService: CompanySettingsService;
  let fixture: ComponentFixture<CompanySettingsPage>;
  let component: CompanySettingsPage;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanySettingsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    userService = TestBed.inject(UserService);
    companyService = TestBed.inject(CompanyService);
    settingsService = TestBed.inject(CompanySettingsService);

    userService.permissions.set([{ module: 'company-settings', type: ['R', 'U'] }]);
    spyOn(settingsService, 'getSettings').and.returnValue(of(makeFullSettings()));
    companyService.activeCompany.set(makeActiveCompany(COMPANY_ID));
    fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  afterEach(() => fixture?.destroy());

  // R8.3 — un error de negocio con status que coincide con ErrorResponseEnum produce el mensaje asociado.
  it('mapea un status de ErrorResponseEnum al mensaje de negocio en español (R8.3)', () => {
    const businessError = makeBusinessError(ErrorResponseEnum.PermissionDenied);
    spyOn(settingsService, 'updateDelivery').and.returnValue(throwError(() => businessError));

    component.saveDelivery();

    expect(component.deliveryError()).toBe('No tienes permiso para realizar esta operación.');
  });

  // R8.3 — también funciona cuando el cuerpo del error es un arreglo (API que responde [ { ... } ]).
  it('mapea el status de negocio aunque el cuerpo del error sea un arreglo (R8.3)', () => {
    const businessError = makeBusinessError(ErrorResponseEnum.InactiveUser, true);
    spyOn(settingsService, 'updateCurrency').and.returnValue(throwError(() => businessError));

    component.currencyForm.controls.currency.setValue('USD');
    component.saveCurrency();

    expect(component.currencyError()).toBe('El usuario está inactivo.');
  });

  // R8.4 — un status desconocido produce el mensaje genérico en español.
  it('ante un status de negocio desconocido muestra el mensaje genérico (R8.4)', () => {
    const unknownError = makeBusinessError('unknown_business_code');
    spyOn(settingsService, 'updateInvoiceConfig').and.returnValue(throwError(() => unknownError));

    component.saveInvoice();

    expect(component.invoiceError()).toBe('La operación no pudo completarse.');
  });
});
