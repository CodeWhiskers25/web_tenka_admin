import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalCustom } from './modal-custom';

describe('ModalCustom', () => {
  let component: ModalCustom;
  let fixture: ComponentFixture<ModalCustom>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalCustom]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ModalCustom);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
