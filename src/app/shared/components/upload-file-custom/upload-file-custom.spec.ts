import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UploadFileCustom } from './upload-file-custom';

describe('UploadFileCustom', () => {
  let component: UploadFileCustom;
  let fixture: ComponentFixture<UploadFileCustom>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UploadFileCustom]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UploadFileCustom);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
