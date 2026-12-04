import { HttpEventType, HttpInterceptorFn } from '@angular/common/http';
import { map } from 'rxjs';
import { AuthService } from '../../auth/services/auth-service';
import { inject } from '@angular/core';

export const refreshTokenInterceptorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  return next(req).pipe(
    map(resp => {
      
      if (resp.type !== HttpEventType.Sent && 'body' in resp && resp.body) {
        const {refreshToken} = resp.body as {refreshToken: string};

        if (refreshToken) {
          authService.token = refreshToken;
        }
      }
      return resp;
    })
  );
};
