import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpinnerCustom } from './spinner-custom';

describe('SpinnerCustom', () => {
  let component: SpinnerCustom;
  let fixture: ComponentFixture<SpinnerCustom>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpinnerCustom]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SpinnerCustom);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
