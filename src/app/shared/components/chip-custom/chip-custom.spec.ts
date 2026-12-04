import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChipCustom } from './chip-custom';

describe('ChipCustom', () => {
  let fixture: ComponentFixture<ChipCustom>;
  let host: HTMLElement;

  const getButton = (): HTMLButtonElement => host.querySelector('button') as HTMLButtonElement;
  const getContainer = (): HTMLElement => host.querySelector('button-custom > div') as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChipCustom]
    }).compileComponents();

    fixture = TestBed.createComponent(ChipCustom);
    fixture.componentRef.setInput('text', 'Lectura');
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  it('muestra el texto recibido', () => {
    expect(getButton().textContent).toContain('Lectura');
  });

  it('emite chipClick al hacer clic', () => {
    const onChipClick = jasmine.createSpy('onChipClick');
    fixture.componentInstance.chipClick.subscribe(onChipClick);

    getButton().click();

    expect(onChipClick).toHaveBeenCalledTimes(1);
  });

  it('no emite chipClick cuando isDisabled es true', () => {
    fixture.componentRef.setInput('isDisabled', true);
    fixture.detectChanges();
    const onChipClick = jasmine.createSpy('onChipClick');
    fixture.componentInstance.chipClick.subscribe(onChipClick);

    getButton().click();

    expect(onChipClick).not.toHaveBeenCalled();
    expect(host.classList).toContain('chip-disabled');
  });

  it('no aplica la clase chip-disabled cuando isDisabled es false', () => {
    expect(host.classList).not.toContain('chip-disabled');
  });

  it('refleja el estado selected en los colores', () => {
    const unselectedBg = getContainer().style.backgroundColor;
    const unselectedColor = getButton().style.color;

    fixture.componentRef.setInput('selected', true);
    fixture.detectChanges();

    expect(getContainer().style.backgroundColor).not.toBe(unselectedBg);
    expect(getContainer().style.backgroundColor).toContain('--color-primary');
    expect(getButton().style.color).not.toBe(unselectedColor);
    expect(getButton().style.color).toContain('--color-primary-content');
  });

  it('usa fondo transparente cuando no está seleccionado', () => {
    expect(getContainer().style.backgroundColor).toBe('transparent');
  });
});
