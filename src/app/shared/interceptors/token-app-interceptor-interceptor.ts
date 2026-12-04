import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

const APP_TOKEN = environment.tokenApp

export const tokenAppInterceptorInterceptor: HttpInterceptorFn = (req, next) => {
  const newReq = req.clone({
    headers: req.headers.append('app-token', APP_TOKEN),
  });
  return next(newReq);
};
