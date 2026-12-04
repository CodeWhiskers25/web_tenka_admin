import { ActiveApplication } from './active-application.interface';
import { ModuleApp } from './module-app.interface';

export interface ModuleCatalog {
  applications: ActiveApplication[];
  modules: ModuleApp[];
}
