import { TestBed } from '@angular/core/testing';
import { CanMatchFn, Route, Router, UrlSegment } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, firstValueFrom, isObservable, of } from 'rxjs';

import { permissionGuard } from './permission-guard';
import { UserService } from '../../admin/services/user-service';
import { Permission } from '../../admin/interfaces/permission.interface';

describe('permissionGuard', () => {
  const executeGuard: CanMatchFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => permissionGuard(...guardParameters));

  let profileLoaded: ReturnType<typeof signal<boolean>>;
  let permissions: ReturnType<typeof signal<Permission[]>>;
  let ensureProfileLoadedSpy: jasmine.Spy;
  let routerSpy: jasmine.SpyObj<Router>;

  const routeWithId = (id?: string): Route =>
    (id ? { data: { id } } : { data: {} }) as Route;
  const segments: UrlSegment[] = [];

  const resolveGuard = (result: ReturnType<CanMatchFn>): Promise<boolean> =>
    firstValueFrom(isObservable(result) ? result : of(result)) as Promise<boolean>;

  beforeEach(() => {
    profileLoaded = signal<boolean>(false);
    permissions = signal<Permission[]>([]);
    ensureProfileLoadedSpy = jasmine.createSpy('ensureProfileLoaded');
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: UserService,
          useValue: {
            profileLoaded,
            permissions,
            ensureProfileLoaded: ensureProfileLoadedSpy,
          },
        },
        { provide: Router, useValue: routerSpy },
      ],
    });
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });

  it('permite la activación cuando el usuario tiene permiso del módulo (R5.4)', async () => {
    permissions.set([{ module: 'company-settings', type: ['R'] }]);
    profileLoaded.set(true);

    const result = await resolveGuard(executeGuard(routeWithId('company-settings'), segments));

    expect(result).toBeTrue();
    expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();
  });

  it('bloquea y redirige a /admin/home cuando falta el permiso del módulo (R5.3)', async () => {
    permissions.set([{ module: 'otro-modulo', type: ['R'] }]);
    profileLoaded.set(true);

    const result = await resolveGuard(executeGuard(routeWithId('company-settings'), segments));

    expect(result).toBeFalse();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledOnceWith('/admin/home');
  });

  it('espera a que el perfil cargue antes de resolver (R5.5)', (done) => {
    permissions.set([{ module: 'company-settings', type: ['R'] }]);
    profileLoaded.set(false);

    const result = executeGuard(routeWithId('company-settings'), segments);

    expect(isObservable(result)).toBeTrue();
    expect(ensureProfileLoadedSpy).toHaveBeenCalledTimes(1);

    let emitted = false;
    (result as Observable<boolean>).subscribe((value) => {
      emitted = true;
      expect(value).toBeTrue();
      done();
    });

    expect(emitted).toBeFalse();
    expect(routerSpy.navigateByUrl).not.toHaveBeenCalled();

    profileLoaded.set(true);
    TestBed.tick();
  });

  it('deniega al concluir la validación si no hay permiso tras cargar el perfil (R5.5)', (done) => {
    permissions.set([]);
    profileLoaded.set(false);

    const result = executeGuard(routeWithId('company-settings'), segments) as Observable<boolean>;

    result.subscribe((value) => {
      expect(value).toBeFalse();
      expect(routerSpy.navigateByUrl).toHaveBeenCalledOnceWith('/admin/home');
      done();
    });

    profileLoaded.set(true);
    TestBed.tick();
  });
});
