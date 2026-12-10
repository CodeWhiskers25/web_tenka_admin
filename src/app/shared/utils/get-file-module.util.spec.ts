import * as fc from 'fast-check';
import { ResourceType } from '../types/resource-type.type';
import { getFileModule } from './get-file-module.util';

const resourceTypeArb = fc.constantFrom<ResourceType>('company', 'category', 'product');

describe('getFileModule', () => {
  it('Feature: image-api-monolith-migration, Property 4: Derivación del módulo de archivo (formato <Resource_Type>_file)', () => {
    fc.assert(
      fc.property(resourceTypeArb, (resourceType) => getFileModule(resourceType) === `${resourceType}_file`),
      { numRuns: 100 },
    );
  });

  it('Feature: image-api-monolith-migration, Property 4: Derivación del módulo de archivo (distinto para tipos diferentes)', () => {
    fc.assert(
      fc.property(
        resourceTypeArb,
        resourceTypeArb,
        (a, b) => a === b || getFileModule(a) !== getFileModule(b),
      ),
      { numRuns: 100 },
    );
  });
});
