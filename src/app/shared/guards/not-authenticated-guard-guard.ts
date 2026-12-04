import { inject } from '@angular/core';
import { CanMatchFn, Route, Router, UrlSegment } from '@angular/router';

export const notAuthenticatedGuardGuard: CanMatchFn = (route: Route, segments: UrlSegment[]) => {
  const router = inject(Router);
  const token = localStorage.getItem('token')
  if(!token)  {
      router.navigateByUrl('/auth/login')
      return false
  };
  return true;
};
