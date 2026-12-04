import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AlertCustom } from './alert-custom';

describe('AlertCustom', () => {
  let component: AlertCustom;
  let fixture: ComponentFixture<AlertCustom>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlertCustom]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AlertCustom);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
