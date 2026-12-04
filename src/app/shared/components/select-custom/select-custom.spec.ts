import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';

import { SelectCustom } from './select-custom';

describe('SelectCustom', () => {
  let component: SelectCustom;
  let fixture: ComponentFixture<SelectCustom>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectCustom]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SelectCustom);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('asigna el valor seleccionado al control', () => {
    const control = new FormControl('');
    fixture.componentRef.setInput('controlForm', control);
    fixture.componentRef.setInput('options', [
      { value: 'COP', label: 'COP - COLOMBIA' },
    ]);
    fixture.detectChanges();

    component.select({ value: 'COP', label: 'COP - COLOMBIA' });

    expect(control.value).toBe('COP');
    expect(component.selectedLabel()).toBe('COP - COLOMBIA');
  });
});
