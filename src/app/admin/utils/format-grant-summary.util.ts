import { ActiveApplication } from '../interfaces/active-application.interface';
import { ModuleApp } from '../interfaces/module-app.interface';
import { RolePermission } from '../interfaces/role-permission.interface';
import { getApplicationLabel } from './get-application-label.util';
import { getModuleLabel } from './get-module-label.util';

export function formatGrantSummary(
  permission: Pick<RolePermission, 'moduleId' | 'moduleName' | 'permissionType'>,
  modules: ModuleApp[],
  applications: ActiveApplication[],
): string {
  const application = getApplicationLabel(permission.moduleId, modules, applications);
  return `${application} / ${getModuleLabel(permission)} (${permission.permissionType})`;
}
