import { TestBed } from '@angular/core/testing';
import { CanMatchFn, Route, Router, UrlSegment } from '@angular/router';

import { notAuthenticatedGuardGuard } from './not-authenticated-guard-guard';

describe('notAuthenticatedGuardGuard', () => {
  const executeGuard: CanMatchFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => notAuthenticatedGuardGuard(...guardParameters));

  let routerSpy: jasmine.SpyObj<Router>;

  const route = {} as Route;
  const segments: UrlSegment[] = [];

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);

    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: routerSpy }],
    });

    localStorage.removeItem('token');
  });

  afterEach(() => {
    localStorage.removeItem('token');
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });

  it('bloquea y redirige a /auth/login cuando no hay token (R5.2)', () => {
    const result = executeGuard(route, segments);

    expect(result).toBeFalse();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledOnceWith('/auth/login');
  });

  it('permite la activación cuando existe token en localStorage', () => {
    localStorage.setItem('token', 'fake-jwt');

    const result = executeGuard(route, segments);

    expect(result).toBeTrue();
    expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();
  });
});
