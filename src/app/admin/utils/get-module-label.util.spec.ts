import * as fc from 'fast-check';
import { getModuleLabel } from './get-module-label.util';

describe('getModuleLabel', () => {
  it('Feature: roles-api-alignment, Property 6: Etiqueta de módulo', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000 }),
        fc.oneof(fc.string(), fc.constant(null), fc.constant(undefined)),
        (moduleId, moduleName) => {
          const permission = { moduleId, moduleName } as Parameters<typeof getModuleLabel>[0];
          const trimmed = moduleName?.trim();
          const expected = trimmed ? trimmed : moduleId;
          expect(getModuleLabel(permission)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});
