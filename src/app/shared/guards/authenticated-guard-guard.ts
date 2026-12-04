import { inject } from '@angular/core';
import { CanMatchFn, Route, Router, UrlSegment } from '@angular/router';

export const authenticatedGuardGuard: CanMatchFn = (route: Route, segments: UrlSegment[]) => {
  const router = inject(Router);
  const token = localStorage.getItem('token')
  if(token)  {
      router.navigateByUrl('/')
      return false
  };
  return true;
};
