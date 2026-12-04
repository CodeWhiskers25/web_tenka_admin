import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InventoryPage } from './inventory-page';
import { provideComponentTestDeps } from '../../../shared/testing/provide-component-test-deps';

describe('InventoryPage', () => {
  let component: InventoryPage;
  let fixture: ComponentFixture<InventoryPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventoryPage],
      providers: provideComponentTestDeps()
    })
    .compileComponents();

    fixture = TestBed.createComponent(InventoryPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
