import { ActiveApplication } from '../interfaces/active-application.interface';
import { ModuleApp } from '../interfaces/module-app.interface';

export function getApplicationLabel(
  moduleId: number,
  modules: ModuleApp[],
  applications: ActiveApplication[],
): string {
  const module = modules.find((item) => item.id === moduleId);
  const application = applications.find((item) => item.id === module?.appId);
  return application?.name ?? '--';
}
