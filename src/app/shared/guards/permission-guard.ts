import { inject } from '@angular/core';
import { CanMatchFn, Route, Router, UrlSegment } from '@angular/router';
import { UserService } from '../../admin/services/user-service';
import { filter, map, take } from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';

export const permissionGuard: CanMatchFn = (route: Route, segments: UrlSegment[]) => {
  const router = inject(Router);
  const userService = inject(UserService);

  const routeId = route.data?.['id'] as string | undefined;

  if (!routeId || routeId === 'admin_home') return true;

  userService.ensureProfileLoaded();

  return toObservable(userService.profileLoaded).pipe(
    filter(loaded => loaded),
    take(1),
    map(() => {
      const hasPermission = userService.permissions().some(p => p.module === routeId);
      if (!hasPermission) {
        router.navigateByUrl('/admin/home');
        return false;
      }
      return true;
    }),
  );
};
