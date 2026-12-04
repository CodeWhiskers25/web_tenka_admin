import { EnvironmentProviders, Provider, signal } from '@angular/core';
import { of } from 'rxjs';

import { Company } from '../../admin/interfaces/company.interface';
import { BranchCountService } from '../../admin/services/branch-count-service';
import { CompanyService } from '../../admin/services/company-service';
import { provideComponentTestDeps } from './provide-component-test-deps';

export const provideCatalogPageTesting = (
  dataProviders: Provider[],
): (Provider | EnvironmentProviders)[] => [
  ...provideComponentTestDeps(),
  {
    provide: CompanyService,
    useValue: {
      activeCompany: signal({ id: 1 } as Company),
      getBranches: () => of({ total: 0 }),
    },
  },
  { provide: BranchCountService, useValue: { branchCount: signal(0) } },
  ...dataProviders,
];
