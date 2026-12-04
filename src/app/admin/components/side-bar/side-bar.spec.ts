import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import * as fc from 'fast-check';

import { SideBar } from './side-bar';
import { UserService } from '../../services/user-service';
import { Permission } from '../../interfaces/permission.interface';

describe('SideBar', () => {
  let component: SideBar;
  let fixture: ComponentFixture<SideBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SideBar],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SideBar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

/**
 * Modela la semántica de `UserService.hasPermission('company-settings', 'R')`:
 * verdadero sii existe un permiso cuyo `module` es `'company-settings'` y alguna
 * de sus acciones (`type`) contiene la subcadena `'R'`, replicando el predicado
 * `.some(t => t.includes(permission))` del servicio.
 */
function expectedCanReadSettings(permissions: Permission[]): boolean {
  return (permissions.find((p) => p.module === 'company-settings')?.type ?? [])
    .some((t) => t.includes('R'));
}

/**
 * Generador de cadenas de acción que mezcla valores típicos (`C`, `R`, `U`, `D`,
 * `CRUD`), la cadena vacía y cadenas arbitrarias, para ejercitar tanto los casos
 * que contienen la acción de lectura (`R`) como los que no.
 */
const actionArb: fc.Arbitrary<string> = fc.oneof(
  fc.constantFrom('C', 'R', 'U', 'D', 'CRUD', 'CRU', 'RU', ''),
  fc.string(),
);

/** Generador de un `Permission` con módulo y conjunto de acciones arbitrarios. */
const permissionArb: fc.Arbitrary<Permission> = fc.record({
  module: fc.oneof(
    fc.constantFrom(
      'company-settings',
      'employee',
      'company',
      'menu',
      'product',
    ),
    fc.string(),
  ),
  type: fc.array(actionArb),
});

describe('SideBar - visibilidad del acceso a configuración', () => {
  let component: SideBar;
  let fixture: ComponentFixture<SideBar>;
  let userService: UserService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SideBar],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SideBar);
    component = fixture.componentInstance;
    userService = TestBed.inject(UserService);
    fixture.detectChanges();
  });

  // Feature: company-switcher-and-settings-access, Property 5: Visibilidad del acceso a configuración según permiso de lectura
  // Validates: Requirements 4.1, 4.2
  it('canReadSettings() es verdadero sii los permisos incluyen company-settings con acción de lectura R', () => {
    fc.assert(
      fc.property(fc.array(permissionArb), (permissions) => {
        userService.permissions.set(permissions);
        fixture.detectChanges();

        // Bicondicional: el acceso a configuración es visible sii el conjunto de
        // permisos contiene el módulo `company-settings` con una acción que
        // incluye la lectura (`R`).
        expect(component.canReadSettings()).toBe(
          expectedCanReadSettings(permissions),
        );
      }),
      { numRuns: 100 },
    );
  });
});

describe('SideBar - Settings_Menu_Item (acceso a Configuración)', () => {
  let component: SideBar;
  let fixture: ComponentFixture<SideBar>;
  let userService: UserService;
  let router: Router;

  /** Permiso que habilita la lectura del módulo de configuración de compañía. */
  const settingsReadPermission: Permission = {
    module: 'company-settings',
    type: ['R'],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SideBar],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SideBar);
    component = fixture.componentInstance;
    userService = TestBed.inject(UserService);
    router = TestBed.inject(Router);
  });

  // Requirements: 4.3 — posición inmediatamente anterior al botón "Cerrar Sesión"
  it('renderiza el botón "Configuración" inmediatamente antes de "Cerrar Sesión" en el footer, sin elementos intermedios', () => {
    // Con permiso de lectura, el acceso a configuración debe estar visible.
    userService.permissions.set([settingsReadPermission]);
    fixture.detectChanges();

    const footer: HTMLElement = fixture.nativeElement.querySelector('.footer');
    expect(footer).toBeTruthy();

    const footerButtons = Array.from(
      footer.querySelectorAll('button-custom'),
    ) as HTMLElement[];

    // El footer contiene exactamente dos botones: Configuración y Cerrar Sesión.
    expect(footerButtons.length).toBe(2);

    const labels = footerButtons.map((btn) =>
      btn.querySelector('label')?.textContent?.trim(),
    );

    // "Configuración" ocupa la posición inmediatamente anterior a "Cerrar Sesión".
    const settingsIndex = labels.indexOf('Configuración');
    const logoutIndex = labels.indexOf('Cerrar Sesión');

    expect(settingsIndex).toBeGreaterThanOrEqual(0);
    expect(logoutIndex).toBeGreaterThanOrEqual(0);
    expect(logoutIndex).toBe(settingsIndex + 1);
  });

  // Requirements: 4.4 — la etiqueta de texto es exactamente "Configuración"
  it('muestra la etiqueta de texto exactamente igual a "Configuración"', () => {
    userService.permissions.set([settingsReadPermission]);
    fixture.detectChanges();

    const footer: HTMLElement = fixture.nativeElement.querySelector('.footer');
    const settingsButton = Array.from(
      footer.querySelectorAll('button-custom'),
    ).find(
      (btn) => (btn as HTMLElement).querySelector('label')?.textContent?.trim() === 'Configuración',
    ) as HTMLElement | undefined;

    expect(settingsButton).toBeTruthy();

    const label = settingsButton!.querySelector('label');
    expect(label?.textContent?.trim()).toBe('Configuración');
  });

  // Requirements: 4.5 — navegación a /admin/company-settings al invocar onOpenSettings()
  it('onOpenSettings() navega a /admin/company-settings', () => {
    const navigateSpy = spyOn(router, 'navigateByUrl');

    component.onOpenSettings();

    expect(navigateSpy).toHaveBeenCalledOnceWith('/admin/company-settings');
  });

  // Requirements: 4.5 — el clic en el botón "Configuración" dispara la navegación
  it('al hacer clic en el botón "Configuración" navega a /admin/company-settings', () => {
    const navigateSpy = spyOn(router, 'navigateByUrl');

    userService.permissions.set([settingsReadPermission]);
    fixture.detectChanges();

    const footer: HTMLElement = fixture.nativeElement.querySelector('.footer');
    const settingsNativeButton = Array.from(
      footer.querySelectorAll('button-custom'),
    ).find(
      (btn) => (btn as HTMLElement).querySelector('label')?.textContent?.trim() === 'Configuración',
    )?.querySelector('button') as HTMLButtonElement | undefined;

    expect(settingsNativeButton).toBeTruthy();

    settingsNativeButton!.click();
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledOnceWith('/admin/company-settings');
  });
});
