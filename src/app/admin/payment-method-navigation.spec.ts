import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Route } from '@angular/router';
import { adminRoutes } from './admin.routes';
import { SideBar } from './components/side-bar/side-bar';
import { UserService } from './services/user-service';
import { PaymentMethodPage } from './pages/payment-method-page/payment-method-page';
import { permissionGuard } from '../shared/guards/permission-guard';
import { buildPermissions } from '../shared/testing/build-permissions';

const findRoute = (routes: Route[], path: string): Route | undefined => {
  for (const route of routes) {
    if (route.path === path) return route;
    const nested = route.children ? findRoute(route.children, path) : undefined;
    if (nested) return nested;
  }
  return undefined;
};

describe('Ruta payment-method', () => {
  const route = findRoute(adminRoutes, 'payment-method');

  it('está registrada con el módulo payment_method y la página de métodos de pago', () => {
    expect(route).toBeDefined();
    expect(route?.data?.['id']).toBe('payment_method');
    expect(route?.component).toBe(PaymentMethodPage);
  });

  it('está protegida con permissionGuard', () => {
    expect(route?.canMatch).toContain(permissionGuard);
  });
});

describe('SideBar - entrada Métodos de pago', () => {
  const render = (grants: Record<string, string[]>) => {
    TestBed.inject(UserService).permissions.set(buildPermissions(grants));
    const fixture = TestBed.createComponent(SideBar);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SideBar],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  it('muestra la entrada dentro del grupo Orden de compra con el permiso R', () => {
    const element = render({ payment_method: ['R'] });
    expect(element.textContent).toContain('Orden de compra');
    expect(element.textContent).toContain('Métodos de pago');
  });

  it('oculta la entrada y el grupo sin permiso sobre payment_method', () => {
    const element = render({ category: ['R'] });
    expect(element.textContent).not.toContain('Métodos de pago');
  });

  it('no muestra la entrada si no hay permisos', () => {
    const element = render({});
    expect(element.textContent).not.toContain('Métodos de pago');
  });
});
