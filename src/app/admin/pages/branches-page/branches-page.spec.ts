import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchesPage } from './branches-page';
import { provideComponentTestDeps } from '../../../shared/testing/provide-component-test-deps';

describe('BranchesPage', () => {
  let component: BranchesPage;
  let fixture: ComponentFixture<BranchesPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchesPage],
      providers: provideComponentTestDeps()
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
