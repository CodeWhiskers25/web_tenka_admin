import * as fc from 'fast-check';
import { ActiveApplication } from '../interfaces/active-application.interface';
import { ModuleApp } from '../interfaces/module-app.interface';
import { OTHER_APPLICATIONS_LABEL } from '../constants/other-applications-label.constant';
import { groupModulesByApplication } from './group-modules-by-application.util';

const applicationsArb = fc
  .uniqueArray(fc.integer({ min: 1, max: 8 }), { maxLength: 6 })
  .map((ids): ActiveApplication[] =>
    ids.map((id) => ({
      id,
      name: `Aplicación ${id}`,
      description: '',
      isActive: true,
      isDelete: false,
    })),
  );

const modulesArb = fc
  .array(fc.integer({ min: 1, max: 10 }), { maxLength: 20 })
  .map((appIds): ModuleApp[] =>
    appIds.map((appId, index) => ({
      id: index + 1,
      appId,
      name: `Módulo ${index + 1}`,
      description: '',
      isActive: true,
      isDelete: false,
    })),
  );

describe('groupModulesByApplication', () => {
  it('Feature: roles-module-refinements, Property 5: Agrupación de módulos por aplicación', () => {
    fc.assert(
      fc.property(applicationsArb, modulesArb, (applications, modules) => {
        const groups = groupModulesByApplication(applications, modules);
        const knownIds = new Set(applications.map((application) => application.id));

        const groupedIds = groups.flatMap((group) => group.modules.map((module) => module.id));
        const everyModuleOnce =
          groupedIds.length === modules.length &&
          modules.every((module) => groupedIds.filter((id) => id === module.id).length === 1);

        const knownGroupsCorrect = groups
          .filter((group) => group.applicationId !== null)
          .every(
            (group) =>
              knownIds.has(group.applicationId as number) &&
              group.modules.every((module) => module.appId === group.applicationId),
          );

        const otherGroups = groups.filter((group) => group.applicationId === null);
        const unknownModules = modules.filter((module) => !knownIds.has(module.appId));
        const othersCorrect =
          otherGroups.length === (unknownModules.length > 0 ? 1 : 0) &&
          otherGroups.every(
            (group) =>
              group.name === OTHER_APPLICATIONS_LABEL &&
              group.modules.length === unknownModules.length &&
              group.modules.every((module, index) => module === unknownModules[index]),
          ) &&
          (otherGroups.length === 0 || groups[groups.length - 1].applicationId === null);

        const noEmptyGroups = groups.every((group) => group.modules.length > 0);

        const expectedKnownOrder = applications
          .filter((application) => modules.some((module) => module.appId === application.id))
          .map((application) => application.id);
        const actualKnownOrder = groups
          .filter((group) => group.applicationId !== null)
          .map((group) => group.applicationId);
        const modulesInOrder = groups
          .filter((group) => group.applicationId !== null)
          .every((group) => {
            const expected = modules.filter((module) => module.appId === group.applicationId);
            return group.modules.every((module, index) => module === expected[index]);
          });

        return (
          everyModuleOnce &&
          knownGroupsCorrect &&
          othersCorrect &&
          noEmptyGroups &&
          JSON.stringify(expectedKnownOrder) === JSON.stringify(actualKnownOrder) &&
          modulesInOrder
        );
      }),
      { numRuns: 100 },
    );
  });
});
