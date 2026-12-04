import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SwitchCustom } from './switch-custom';

describe('SwitchCustom', () => {
  let component: SwitchCustom;
  let fixture: ComponentFixture<SwitchCustom>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SwitchCustom]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SwitchCustom);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('alterna el estado al invocar toggle', () => {
    expect(component.checked()).toBe(false);
    component.toggle();
    expect(component.checked()).toBe(true);
  });

  it('no alterna cuando está deshabilitado', () => {
    fixture.componentRef.setInput('isDisabled', true);
    component.toggle();
    expect(component.checked()).toBe(false);
  });
});
