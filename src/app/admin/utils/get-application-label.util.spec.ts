import * as fc from 'fast-check';
import { ActiveApplication } from '../interfaces/active-application.interface';
import { ModuleApp } from '../interfaces/module-app.interface';
import { getApplicationLabel } from './get-application-label.util';

const moduleArbitrary: fc.Arbitrary<ModuleApp> = fc.record({
  id: fc.integer({ min: 1, max: 8 }),
  appId: fc.integer({ min: 1, max: 8 }),
  name: fc.string(),
  description: fc.string(),
  isActive: fc.boolean(),
  isDelete: fc.boolean(),
});

const applicationArbitrary: fc.Arbitrary<ActiveApplication> = fc.record({
  id: fc.integer({ min: 1, max: 8 }),
  name: fc.string(),
  description: fc.string(),
  isActive: fc.boolean(),
  isDelete: fc.boolean(),
});

describe('getApplicationLabel', () => {
  it('Feature: roles-module-refinements, Property 6: Etiqueta de aplicación de un módulo', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }),
        fc.array(moduleArbitrary, { maxLength: 8 }),
        fc.array(applicationArbitrary, { maxLength: 8 }),
        (moduleId, modules, applications) => {
          const module = modules.find((item) => item.id === moduleId);
          const application = module
            ? applications.find((item) => item.id === module.appId)
            : undefined;
          const expected = application ? application.name : '--';
          expect(getApplicationLabel(moduleId, modules, applications)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});
