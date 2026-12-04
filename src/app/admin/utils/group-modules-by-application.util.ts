import { ActiveApplication } from '../interfaces/active-application.interface';
import { ModuleApp } from '../interfaces/module-app.interface';
import { ModuleGroup } from '../interfaces/module-group.interface';
import { OTHER_APPLICATIONS_LABEL } from '../constants/other-applications-label.constant';

export function groupModulesByApplication(
  applications: ActiveApplication[],
  modules: ModuleApp[],
): ModuleGroup[] {
  const knownIds = new Set(applications.map((application) => application.id));

  const groups: ModuleGroup[] = applications.map((application) => ({
    applicationId: application.id,
    name: application.name,
    modules: modules.filter((module) => module.appId === application.id),
  }));

  const unknownModules = modules.filter((module) => !knownIds.has(module.appId));
  groups.push({ applicationId: null, name: OTHER_APPLICATIONS_LABEL, modules: unknownModules });

  return groups.filter((group) => group.modules.length > 0);
}
