import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideCatalogPageTesting } from '../../../shared/testing/provide-catalog-page-testing';
import { environment } from '../../../../environments/environment';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { SelectionResult } from '../../interfaces/selection-result.interface';
import { SelectionValidatorPanel } from './selection-validator-panel';

const selectionUrl = `${environment.baseUrl}/modifier/1/menu-item/10/selection`;

const buildItem = (minSelection: number): MenuItem => ({
  id: 10,
  menuCategoryId: 3,
  productId: 5,
  price: 20,
  isActive: true,
  modifiers: [
    {
      assignmentId: 1,
      groupId: 7,
      groupName: 'Salsas',
      minSelection,
      maxSelection: 2,
      isRequired: minSelection > 0,
      options: [
        { id: 100, name: 'Picante', extraPrice: 1.5 } as never,
        { id: 101, name: 'Suave', extraPrice: 0 } as never,
      ],
    },
  ],
});

const selectionResult: SelectionResult = {
  menuItemId: 10,
  basePrice: 20,
  extrasTotal: 1.5,
  finalPrice: 21.5,
  options: [{ id: 100, name: 'Picante', extraPrice: 1.5, groupId: 7, groupName: 'Salsas' } as never],
};

describe('SelectionValidatorPanel', () => {
  let fixture: ComponentFixture<SelectionValidatorPanel>;
  let component: SelectionValidatorPanel;
  let http: HttpTestingController;
  let closedEvents: (string | null)[];

  const element = () => fixture.nativeElement as HTMLElement;

  const setup = (item: MenuItem) => {
    fixture = TestBed.createComponent(SelectionValidatorPanel);
    component = fixture.componentInstance;
    closedEvents = [];
    component.closed.subscribe((message) => closedEvents.push(message));
    fixture.componentRef.setInput('companyId', 1);
    fixture.componentRef.setInput('item', item);
    fixture.detectChanges();
  };

  const clickButton = (text: string) => {
    const button = Array.from(element().querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
    button!.click();
    fixture.detectChanges();
  };

  const checkOption = (index: number) => {
    const checkbox = element().querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[index];
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectionValidatorPanel],
      providers: provideCatalogPageTesting([]),
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('muestra el resumen de precios con dos decimales', () => {
    setup(buildItem(0));
    checkOption(0);
    clickButton('Validar');
    http.expectOne(selectionUrl).flush(selectionResult);
    fixture.detectChanges();
    const summary = element().querySelector('.selection-validator-summary')!.textContent!;
    expect(summary).toContain('20.00');
    expect(summary).toContain('1.50');
    expect(summary).toContain('21.50');
    expect(summary).toContain('Salsas: Picante');
  });

  it('bloquea la petición cuando la validación del cliente falla', () => {
    setup(buildItem(1));
    clickButton('Validar');
    http.expectNone(selectionUrl);
    expect(element().querySelector('.selection-validator-error')!.textContent).toContain('Salsas');
  });

  it('envía optionIds vacío cuando no hay opciones elegidas y el grupo es opcional', () => {
    setup(buildItem(0));
    clickButton('Validar');
    const request = http.expectOne(selectionUrl);
    expect(request.request.body).toEqual({ optionIds: [] });
    request.flush({ ...selectionResult, extrasTotal: 0, finalPrice: 20, options: [] });
    fixture.detectChanges();
    expect(element().querySelector('.selection-validator-chosen')!.textContent).toContain('Sin opciones elegidas');
  });

  it('muestra el error general en un 422', () => {
    setup(buildItem(0));
    checkOption(0);
    clickButton('Validar');
    http
      .expectOne(selectionUrl)
      .flush([{ msg: 'La opción no pertenece al ítem' }], { status: 422, statusText: 'Unprocessable Entity' });
    fixture.detectChanges();
    expect(element().querySelector('alert-custom')!.textContent).toContain('La opción no pertenece al ítem');
    expect(closedEvents).toEqual([]);
  });

  it('se cierra con el mensaje en un 404', () => {
    setup(buildItem(0));
    checkOption(0);
    clickButton('Validar');
    http
      .expectOne(selectionUrl)
      .flush([{ msg: 'Ítem no encontrado' }], { status: 404, statusText: 'Not Found' });
    expect(closedEvents).toEqual(['Ítem no encontrado']);
  });
});
