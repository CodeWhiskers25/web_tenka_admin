import { Route, Routes } from '@angular/router';

import adminRoutes from './admin.routes';
import { notAuthenticatedGuardGuard } from '../shared/guards/not-authenticated-guard-guard';
import { permissionGuard } from '../shared/guards/permission-guard';
import { CompanySettingsPage } from './pages/company-settings-page/company-settings-page';

describe('adminRoutes', () => {
  const childRoutes: Routes = adminRoutes[0].children ?? [];

  const findRoute = (path: string): Route | undefined =>
    childRoutes.find(route => route.path === path);

  it('debe registrar la ruta company-settings con el id y título esperados', () => {
    const route = findRoute('company-settings');

    expect(route).toBeDefined();
    expect(route?.data?.['id']).toBe('company-settings');
    expect(route?.data?.['title']).toBe('Configuración');
    expect(route?.component).toBe(CompanySettingsPage);
  });

  it('debe proteger company-settings con notAuthenticatedGuardGuard y permissionGuard en orden', () => {
    const route = findRoute('company-settings');

    expect(route?.canMatch).toEqual([notAuthenticatedGuardGuard, permissionGuard]);
  });
});
