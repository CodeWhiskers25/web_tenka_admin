import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { tokenAppInterceptorInterceptor } from './shared/interceptors/token-app-interceptor-interceptor';
import { tokenAuthInterceptorInterceptor } from './shared/interceptors/token-auth-interceptor-interceptor';
import { httpErrorInterceptor } from './shared/interceptors/http-error-interceptor';
import { companyContextInterceptor } from './shared/interceptors/company-context-interceptor';
import { refreshTokenInterceptorInterceptor } from './shared/interceptors/refresh-token-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        refreshTokenInterceptorInterceptor,
        tokenAuthInterceptorInterceptor,
        tokenAppInterceptorInterceptor,
        companyContextInterceptor,
        httpErrorInterceptor,
      ])
    ),
  ]
};
