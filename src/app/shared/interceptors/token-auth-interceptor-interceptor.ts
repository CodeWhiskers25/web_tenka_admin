import { HttpInterceptorFn } from '@angular/common/http';

export const tokenAuthInterceptorInterceptor: HttpInterceptorFn = (req, next) => {

  const token = localStorage.getItem('token')
  if(!token) return next(req);

  const newReq = req.clone({
    headers: req.headers.append('Authorization', `Bearer ${token}`),
  });
  return next(newReq);
};
