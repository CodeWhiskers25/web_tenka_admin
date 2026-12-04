import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject, of, throwError } from 'rxjs';
import * as fc from 'fast-check';
import { BranchSelector } from './branch-selector';
import { CompanyService } from '../../services/company-service';
import { CatalogCloneService } from '../../services/catalog-clone-service';
import { MainService } from '../../../shared/services/main-service';
import { Branch } from '../../interfaces/branch.interface';

describe('BranchSelector', () => {
  const numRuns = 100;
  const notABranchMessage = 'La empresa destino debe ser una sucursal de la empresa propietaria';

  let getBranches: jasmine.Spy;
  let clone: jasmine.Spy;

  const buildBranch = (id: number, name: string): Branch => ({
    id,
    name,
    document: '',
    description: '',
    address: '',
    phone: '',
    documentLegalRepresentative: '',
    latitude: null,
    longitude: null,
    logoUrl: null,
    isActive: true,
  });

  const createSelector = (branches$: Observable<{ branches: Branch[] }>): ComponentFixture<BranchSelector> => {
    getBranches.and.returnValue(branches$);
    const fixture = TestBed.createComponent(BranchSelector);
    fixture.componentRef.setInput('kind', 'category');
    fixture.componentRef.setInput('source', { id: 1, name: 'Origen' });
    fixture.componentRef.setInput('companyId', 10);
    fixture.detectChanges();
    return fixture;
  };

  const optionNames = (fixture: ComponentFixture<BranchSelector>): string[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.branch-selector-option span')).map((el) =>
      ((el as HTMLElement).textContent ?? '').trim()
    );

  const checkedStates = (fixture: ComponentFixture<BranchSelector>): boolean[] =>
    Array.from(fixture.nativeElement.querySelectorAll('input[type="radio"]')).map(
      (el) => (el as HTMLInputElement).checked
    );

  const branchListArbitrary = fc
    .uniqueArray(fc.integer({ min: 1, max: 100000 }), { minLength: 1, maxLength: 12 })
    .chain((ids) =>
      fc
        .array(fc.stringMatching(/^[A-Za-z0-9]{1,12}$/), { minLength: ids.length, maxLength: ids.length })
        .map((names) => ids.map((id, index) => buildBranch(id, names[index])))
    );

  beforeEach(async () => {
    getBranches = jasmine.createSpy('getBranches');
    clone = jasmine.createSpy('clone');
    await TestBed.configureTestingModule({
      imports: [BranchSelector],
      providers: [
        { provide: CompanyService, useValue: { getBranches } },
        { provide: CatalogCloneService, useValue: { clone } },
        { provide: MainService, useValue: { errorModal: jasmine.createSpy('errorModal') } },
      ],
    }).compileComponents();
  });

  it('Feature: catalog-clone-to-branches, Property 11: las sucursales se listan en el orden recibido de la API', () => {
    fc.assert(
      fc.property(branchListArbitrary, (branches) => {
        const fixture = createSelector(of({ branches }));
        const result = JSON.stringify(optionNames(fixture)) === JSON.stringify(branches.map((b) => b.name));
        fixture.destroy();
        return result;
      }),
      { numRuns }
    );
  });

  it('Feature: catalog-clone-to-branches, Property 10: seleccionar una segunda sucursal deja la primera deseleccionada', () => {
    const scenario = branchListArbitrary
      .filter((branches) => branches.length >= 2)
      .chain((branches) =>
        fc
          .tuple(fc.nat({ max: branches.length - 1 }), fc.nat({ max: branches.length - 2 }))
          .map(([first, offset]) => ({ branches, first, second: (first + 1 + offset) % branches.length }))
      );

    fc.assert(
      fc.property(scenario, ({ branches, first, second }) => {
        const fixture = createSelector(of({ branches }));
        fixture.componentInstance.select(branches[first].id);
        fixture.detectChanges();
        fixture.componentInstance.select(branches[second].id);
        fixture.detectChanges();
        const states = checkedStates(fixture);
        const result =
          fixture.componentInstance.selectedBranchId() === branches[second].id &&
          states.filter(Boolean).length === 1 &&
          states[second] === true &&
          states[first] === false;
        fixture.destroy();
        return result;
      }),
      { numRuns }
    );
  });

  it('muestra el mensaje de sin sucursales y mantiene el botón deshabilitado con cero sucursales', () => {
    const fixture = createSelector(of({ branches: [] }));

    expect(fixture.componentInstance.hasNoBranches()).toBeTrue();
    expect(fixture.componentInstance.canConfirm()).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('No hay sucursales disponibles.');
    expect(fixture.nativeElement.querySelectorAll('input[type="radio"]').length).toBe(0);
  });

  it('muestra el error de carga y mantiene el botón deshabilitado cuando falla la carga', () => {
    const fixture = createSelector(throwError(() => new Error('fallo')) as Observable<{ branches: Branch[] }>);

    expect(fixture.componentInstance.branchesFailed()).toBeTrue();
    expect(fixture.componentInstance.canConfirm()).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar las sucursales.');
  });

  it('conserva la selección y rehabilita el botón cuando el clonado falla con un error que permite reintentar', () => {
    const cloneResponse$ = new Subject<unknown>();
    clone.and.returnValue(cloneResponse$);
    const fixture = createSelector(of({ branches: [buildBranch(5, 'Centro'), buildBranch(6, 'Norte')] }));
    const component = fixture.componentInstance;

    component.select(6);
    fixture.detectChanges();
    expect(component.canConfirm()).toBeTrue();

    component.confirm();
    fixture.detectChanges();
    expect(component.isSubmitting()).toBeTrue();
    expect(component.canConfirm()).toBeFalse();

    cloneResponse$.error(
      new HttpErrorResponse({ status: 409, error: [{ msg: notABranchMessage }] })
    );
    fixture.detectChanges();

    expect(component.isSubmitting()).toBeFalse();
    expect(component.selectedBranchId()).toBe(6);
    expect(component.canConfirm()).toBeTrue();
    expect(component.errorMessage()).toBe(notABranchMessage);
    expect(fixture.nativeElement.textContent).toContain(notABranchMessage);
  });
});
