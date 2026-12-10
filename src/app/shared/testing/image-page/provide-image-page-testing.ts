import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { httpErrorInterceptor } from '../../interceptors/http-error-interceptor';
import { provideCatalogPageTesting } from '../provide-catalog-page-testing';
export const provideImagePageTesting = (): (Provider | EnvironmentProviders)[] =>
  provideCatalogPageTesting([], [
    provideRouter([]),
    provideHttpClient(withInterceptors([httpErrorInterceptor])),
    provideHttpClientTesting(),
  ]);
