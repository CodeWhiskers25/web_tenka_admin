import { TestBed } from '@angular/core/testing';

import { MainService } from './main-service';
import { provideComponentTestDeps } from '../testing/provide-component-test-deps';

describe('MainService', () => {
  let service: MainService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: provideComponentTestDeps()});
    service = TestBed.inject(MainService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
