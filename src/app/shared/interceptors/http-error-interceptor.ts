import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import ErrorResponseI from '../modules/interfaces/error-response-interface';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';

import { IModal } from '../modules/interfaces/modal.interface';
import { MainService } from '../services/main-service';
import { AuthService } from '../../auth/services/auth-service';
import ErrorResponseEnum from '../modules/enums/error-response-enum';
import { Router } from '@angular/router';
import { ERROR_FALLBACK_MESSAGE } from '../tokens/error-fallback-message.token';
import { HANDLE_ERROR_LOCALLY } from '../tokens/handle-error-locally.token';
import { shouldHandleErrorLocally } from '../utils/should-handle-error-locally.util';

function parseError(httpError: HttpErrorResponse): ErrorResponseI {
  const raw = httpError.error;

  if (Array.isArray(raw)) {
    return raw[0] as ErrorResponseI;
  }

  return raw as ErrorResponseI;
}

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const mainService = inject(MainService);
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((httpError: HttpErrorResponse) => {
      if (req.headers.has('X-Skip-Error-Interceptor')) {
        return throwError(() => httpError);
      }

      const error = parseError(httpError);
      if (req.context.get(HANDLE_ERROR_LOCALLY) && shouldHandleErrorLocally(error?.status)) {
        return throwError(() => httpError);
      }

      const errorMsg = error?.msg?.trim() || req.context.get(ERROR_FALLBACK_MESSAGE) || 'Error desconocido';

      if (error?.status == ErrorResponseEnum.PermissionDenied) {
        mainService.modalError({
          errorMsg,
          isPasswordChange: false,
          isLogOut: false,
          isOpenModal: true,
          alertType: "ERROR",
        });
        return throwError(() => httpError);
      }

      const modal: IModal = {
        errorMsg,
        isPasswordChange: false,
        isLogOut: false,
        isOpenModal: true,
        alertType: "ERROR",
      };

      if (error?.status == ErrorResponseEnum.PasswordChangeRequired) {
        modal.isPasswordChange = true;
        modal.alertType = "WARNING";
        authService.token = error.token!;
      }

      if (error?.status == ErrorResponseEnum.UserLogged) {
        modal.isLogOut = true;
        modal.alertType = "WARNING";
        authService.clearToken();
        router.navigateByUrl('/auth/login');
      }

      mainService.modalError(modal);
      return throwError(() => httpError);
    }),
  );
};
