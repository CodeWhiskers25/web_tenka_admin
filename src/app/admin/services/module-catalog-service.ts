import { inject, Injectable } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';

import { ModuleCatalog } from '../interfaces/module-catalog.interface';
import { ApplicationService } from './application-service';
import { ModuleAppService } from './module-app-service';

@Injectable({ providedIn: 'root' })
export class ModuleCatalogService {
  private applicationService = inject(ApplicationService);
  private moduleAppService = inject(ModuleAppService);

  load(): Observable<ModuleCatalog> {
    return forkJoin({
      applications: this.applicationService.getActiveApplications(),
      modules: this.moduleAppService.getModules(undefined),
    });
  }
}
