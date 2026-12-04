import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItemsPage } from './items-page';
import { provideComponentTestDeps } from '../../../../../shared/testing/provide-component-test-deps';

describe('ItemsPage', () => {
  let component: ItemsPage;
  let fixture: ComponentFixture<ItemsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItemsPage],
      providers: provideComponentTestDeps()
    })
    .compileComponents();

    fixture = TestBed.createComponent(ItemsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
