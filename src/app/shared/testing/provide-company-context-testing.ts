import { EnvironmentProviders, Provider, WritableSignal } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { Company } from '../../admin/interfaces/company.interface';
import { CompanyService } from '../../admin/services/company-service';
import { companyContextInterceptor } from '../interceptors/company-context-interceptor';

export const provideCompanyContextTesting = (
  activeCompany: WritableSignal<Company | null>,
): (Provider | EnvironmentProviders)[] => [
  provideHttpClient(withInterceptors([companyContextInterceptor])),
  provideHttpClientTesting(),
  { provide: CompanyService, useValue: { activeCompany } },
];
