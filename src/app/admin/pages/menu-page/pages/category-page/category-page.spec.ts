import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CategoryPage } from './category-page';
import { provideComponentTestDeps } from '../../../../../shared/testing/provide-component-test-deps';

describe('CategoryPage', () => {
  let component: CategoryPage;
  let fixture: ComponentFixture<CategoryPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryPage],
      providers: provideComponentTestDeps()
    })
    .compileComponents();

    fixture = TestBed.createComponent(CategoryPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
