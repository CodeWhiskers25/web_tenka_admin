import { ModuleApp } from './module-app.interface';

export interface ModuleGroup {
  applicationId: number | null;
  name: string;
  modules: ModuleApp[];
}
