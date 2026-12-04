import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import * as fc from 'fast-check';

import { Profile } from './profile';
import { CompanyService } from '../../../../services/company-service';
import { Company } from '../../../../interfaces/company.interface';
import { CompanyOption } from '../../../../type/company-option.type';

describe('Profile', () => {
  let component: Profile;
  let fixture: ComponentFixture<Profile>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

/**
 * Construye una `Company` mínima para fijar la compañía activa en las pruebas,
 * rellenando con valores estables los campos no relevantes para `onSelect`.
 */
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

/** Generador de una `CompanyOption` arbitraria del listado del switcher. */
const companyOptionArb: fc.Arbitrary<CompanyOption> = fc.record({
  companyId: fc.integer({ min: 1, max: 1_000_000 }),
  name: fc.string(),
  logoUrl: fc.option(fc.webUrl(), { nil: null }),
  isMain: fc.boolean(),
});

/**
 * Compañía activa: un `id` arbitrario o la ausencia de compañía activa (null),
 * para ejercitar también el caso sin Active_Company (siempre se invoca).
 */
const activeCompanyIdArb: fc.Arbitrary<number | null> = fc.option(
  fc.integer({ min: 1, max: 1_000_000 }),
  { nil: null },
);

describe('Profile - reselección de la compañía activa', () => {
  let component: Profile;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    component = TestBed.createComponent(Profile).componentInstance;
  });

  // Feature: company-switcher-and-settings-access, Property 4: Reselección de la compañía activa es idempotente
  // Validates: Requirements 3.4, 3.5
  it('onSelect siempre cierra el listado e invoca selectCompany sii el companyId difiere del activo', () => {
    const companyService = TestBed.inject(CompanyService);
    const selectSpy = spyOn(companyService, 'selectCompany');

    fc.assert(
      fc.property(companyOptionArb, activeCompanyIdArb, (option, activeId) => {
        // Reinicia el historial de llamadas para evaluar cada ejecución de forma aislada.
        selectSpy.calls.reset();

        // Fija la compañía activa (o la ausencia de ella) para esta ejecución.
        companyService.activeCompany.set(
          activeId === null ? null : makeActiveCompany(activeId),
        );

        // El listado parte abierto para comprobar que onSelect siempre lo cierra.
        component.isOpen.set(true);

        component.onSelect(option);

        // El listado siempre queda oculto tras la selección (R3.4).
        expect(component.isOpen()).toBeFalse();

        // selectCompany se invoca si y solo si el companyId difiere del activo;
        // sin compañía activa (activeId === null) siempre difiere y se invoca (R3.5).
        const shouldSelect = option.companyId !== activeId;
        if (shouldSelect) {
          expect(selectSpy).toHaveBeenCalledOnceWith(option.companyId);
        } else {
          expect(selectSpy).not.toHaveBeenCalled();
        }
      }),
      { numRuns: 100 },
    );
  });
});

// ===========================================================================
// Unit tests del Company_Switcher (tarea 5.4)
// Cubren: abrir/cerrar (R2.1, R2.2), getBranches con id correcto (R2.3),
// spinner durante la carga (R2.8), selectCompany al seleccionar (R3.1),
// indicador de selección (R3.6), error de selección preserva la activa (R3.7)
// y header con marcador '--', nombre y logo (R1.2, R1.4, R3.2, R3.3).
// ===========================================================================

import { By } from '@angular/platform-browser';
import { NEVER, of } from 'rxjs';

import { Branch } from '../../../../interfaces/branch.interface';
import { Response } from '../../../../interfaces/response.interface';
import { AvatarCustom } from '../../../../../shared/components/avatar-custom/avatar-custom';

/** Crea una `Company` mínima válida con el id, nombre y logo indicados. */
function makeCompany(id: number, name = `Compañía ${id}`, logoUrl: string | null = null): Company {
  return {
    id,
    parentId: null,
    document: `DOC-${id}`,
    name,
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl,
    isActive: true,
  };
}

/** Crea una `Branch` mínima válida con el id, nombre y logo indicados. */
function makeBranch(id: number, name = `Sucursal ${id}`, logoUrl: string | null = null): Branch {
  return {
    id,
    parentId: 1,
    document: `DOC-${id}`,
    name,
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl,
    isActive: true,
  };
}

/** Respuesta paginada de sucursales. */
function branchesResponse(branches: Branch[]): Response & { branches: Branch[] } {
  return {
    total: branches.length,
    page: 1,
    limit: 10,
    totalPages: branches.length ? 1 : 0,
    hasNextPage: false,
    branches,
  };
}

describe('Profile - Company_Switcher (unit)', () => {
  let component: Profile;
  let fixture: ComponentFixture<Profile>;
  let companyService: CompanyService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
    companyService = TestBed.inject(CompanyService);

    // La mayoría de los casos parten de una compañía principal conocida.
    companyService.userCompany.set(makeCompany(1, 'Tenka', null));
  });

  /** Devuelve el elemento del listado desplegable del switcher, si existe. */
  function switcherMenu(): HTMLElement | null {
    return fixture.nativeElement.querySelector('.switcher-menu');
  }

  // ── Abrir / cerrar el desplegable (R2.1, R2.2) ────────────────────────────

  it('toggle() debería abrir el desplegable cuando está oculto (R2.1)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    expect(component.isOpen()).toBeFalse();
    component.toggle();

    expect(component.isOpen()).toBeTrue();
  });

  it('toggle() debería renderizar el listado al abrir (R2.1)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    component.toggle();
    fixture.detectChanges();

    expect(switcherMenu()).not.toBeNull();
  });

  it('toggle() debería cerrar el desplegable cuando está visible (R2.2)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    component.toggle(); // abre
    component.toggle(); // cierra

    expect(component.isOpen()).toBeFalse();
  });

  it('close() debería ocultar el listado (R2.2)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    component.toggle();
    fixture.detectChanges();
    expect(switcherMenu()).not.toBeNull();

    component.close();
    fixture.detectChanges();

    expect(component.isOpen()).toBeFalse();
    expect(switcherMenu()).toBeNull();
  });

  it('clic fuera del bloque de perfil debería cerrar el desplegable (R2.2)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    component.toggle();
    expect(component.isOpen()).toBeTrue();

    // Un clic en un elemento ajeno a app-profile dispara el cierre.
    const outside = document.createElement('div');
    document.body.appendChild(outside);
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.body.removeChild(outside);

    expect(component.isOpen()).toBeFalse();
  });

  // ── Carga de sucursales con el id correcto (R2.3) ─────────────────────────

  it('al abrir debería solicitar las sucursales con el id de la compañía principal (R2.3)', () => {
    const spy = spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    // userCompany (id 1) ya fijada en beforeEach.
    component.toggle();

    expect(spy).toHaveBeenCalledOnceWith(1);
  });

  it('loadBranches() debería poblar las sucursales recibidas (R2.3)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(
      of(branchesResponse([makeBranch(2), makeBranch(3)])),
    );

    component.loadBranches();

    expect(component.branches().map((b) => b.id)).toEqual([2, 3]);
    expect(component.options().length).toBe(3); // principal + 2 sucursales
  });

  it('no debería solicitar sucursales si no hay compañía principal (R2.3)', () => {
    companyService.userCompany.set(null);
    const spy = spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    component.loadBranches();

    expect(spy).not.toHaveBeenCalled();
  });

  // ── Spinner durante la carga de sucursales (R2.8) ─────────────────────────

  it('debería mostrar el spinner mientras se cargan las sucursales y ocultarlo al terminar (R2.8)', () => {
    // No se completa el observable para mantener el estado de carga visible.
    spyOn(companyService, 'getBranches').and.returnValue(NEVER);

    component.toggle();
    fixture.detectChanges();

    expect(component.isLoadingBranches()).toBeTrue();
    const spinner = fixture.nativeElement.querySelector('.switcher-menu spinner-custom');
    expect(spinner).not.toBeNull();
    // No se renderizan opciones mientras carga.
    expect(fixture.nativeElement.querySelector('.switcher-option')).toBeNull();
  });

  it('al terminar la carga debería ocultar el spinner y mostrar las opciones (R2.8)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([makeBranch(2)])));

    component.toggle();
    fixture.detectChanges();

    expect(component.isLoadingBranches()).toBeFalse();
    expect(fixture.nativeElement.querySelector('.switcher-menu spinner-custom')).toBeNull();
    const options = fixture.nativeElement.querySelectorAll('.switcher-option');
    expect(options.length).toBe(2); // principal + 1 sucursal
  });

  // ── Sucursales vacías: solo la compañía principal (R2.9) ──────────────────

  it('con cero sucursales debería mostrar solo la compañía principal (R2.9)', () => {
    spyOn(companyService, 'getBranches').and.returnValue(of(branchesResponse([])));

    component.toggle();

    expect(component.isLoadingBranches()).toBeFalse();
    expect(component.options().length).toBe(1);
    expect(component.options()[0].companyId).toBe(1);
  });

  // ── selectCompany al seleccionar una Company_Option (R3.1) ────────────────

  it('onSelect() debería invocar selectCompany con el companyId de la opción (R3.1)', () => {
    const spy = spyOn(companyService, 'selectCompany');
    companyService.activeCompany.set(makeCompany(1));

    component.onSelect({ companyId: 2, name: 'Sucursal', logoUrl: null, isMain: false });

    expect(spy).toHaveBeenCalledOnceWith(2);
    expect(component.isOpen()).toBeFalse();
  });

  it('onSelect() de la compañía ya activa no debería invocar selectCompany (R3.1)', () => {
    const spy = spyOn(companyService, 'selectCompany');
    companyService.activeCompany.set(makeCompany(2));

    component.onSelect({ companyId: 2, name: 'Activa', logoUrl: null, isMain: true });

    expect(spy).not.toHaveBeenCalled();
    expect(component.isOpen()).toBeFalse();
  });

  // ── Indicador de selección en curso (R3.6) ────────────────────────────────

  it('debería mostrar el spinner de selección en el header mientras isLoadingActiveCompany es true (R3.6)', () => {
    companyService.isLoadingActiveCompany.set(true);
    fixture.detectChanges();

    expect(component.isSelecting()).toBeTrue();
    const spinner = fixture.nativeElement.querySelector('.profile > div spinner-custom');
    expect(spinner).not.toBeNull();
    // El chevron no se muestra mientras hay selección en curso.
    expect(fixture.nativeElement.querySelector('.icon-chevron-down')).toBeNull();
  });

  it('debería mostrar el chevron y ocultar el spinner cuando no hay selección en curso (R3.6)', () => {
    companyService.isLoadingActiveCompany.set(false);
    fixture.detectChanges();

    expect(component.isSelecting()).toBeFalse();
    expect(fixture.nativeElement.querySelector('.icon-chevron-down')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.profile > div spinner-custom')).toBeNull();
  });

  // ── Error de selección preserva la compañía activa previa (R3.7) ──────────

  it('debería exponer selectError desde el servicio y conservar la compañía activa previa (R3.7)', () => {
    const previous = makeCompany(1, 'Original');
    companyService.activeCompany.set(previous);
    companyService.activeCompanyError.set('No se pudo cambiar la compañía activa.');
    fixture.detectChanges();

    // El error se refleja en el componente y la activa previa no cambia.
    expect(component.selectError()).toBe('No se pudo cambiar la compañía activa.');
    expect(component.activeCompany()).toBe(previous);

    // Se renderiza el alert de error de selección.
    const alert = fixture.nativeElement.querySelector('.profile > alert-custom');
    expect(alert).not.toBeNull();
    expect((alert as HTMLElement).getAttribute('typeAlert')).toBe('ERROR');
  });

  // ── Header: marcador '--', nombre y logo (R1.2, R1.4, R3.2, R3.3) ─────────

  it('debería mostrar el marcador "--" cuando no hay compañía activa (R1.4)', () => {
    companyService.activeCompany.set(null);
    fixture.detectChanges();

    const companyName = fixture.nativeElement.querySelectorAll('.profile-info p')[1] as HTMLElement;
    expect(companyName.textContent?.trim()).toBe('--');
  });

  it('debería mostrar el nombre de la compañía activa cuando existe (R3.2)', () => {
    companyService.activeCompany.set(makeCompany(5, 'Mi Negocio', null));
    fixture.detectChanges();

    const companyName = fixture.nativeElement.querySelectorAll('.profile-info p')[1] as HTMLElement;
    expect(companyName.textContent?.trim()).toBe('Mi Negocio');
  });

  it('debería pasar el logoUrl de la compañía activa al avatar del header (R1.2, R3.3)', () => {
    companyService.activeCompany.set(makeCompany(5, 'Mi Negocio', 'https://cdn.test/logo.png'));
    fixture.detectChanges();

    // El src es un signal input, se lee desde la instancia del avatar-custom.
    const avatarDe = fixture.debugElement.query(By.css('.profile > div avatar-custom'));
    expect(avatarDe).not.toBeNull();
    expect((avatarDe.componentInstance as AvatarCustom).src()).toBe('https://cdn.test/logo.png');
  });

  it('debería dejar el avatar en null (fallback) cuando la compañía activa no tiene logo (R3.3)', () => {
    companyService.activeCompany.set(makeCompany(5, 'Mi Negocio', null));
    fixture.detectChanges();

    const avatarDe = fixture.debugElement.query(By.css('.profile > div avatar-custom'));
    expect(avatarDe).not.toBeNull();
    // src null: el avatar-custom resuelve a su imagen de reemplazo (fallback).
    expect((avatarDe.componentInstance as AvatarCustom).src()).toBeNull();
  });
});
