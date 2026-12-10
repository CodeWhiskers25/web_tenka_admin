import * as fc from 'fast-check';
import { ResourceType } from '../types/resource-type.type';
import { buildFileRoute } from './build-file-route.util';

const baseUrlArb = fc.webUrl({ validSchemes: ['http', 'https'], withQueryParameters: false, withFragments: false });
const identifierArb = fc.oneof(fc.integer({ min: 1, max: 1_000_000 }), fc.uuid());
const resourceTypeArb = fc.constantFrom<ResourceType>('company', 'category', 'product');

describe('buildFileRoute', () => {
  it('Feature: image-api-monolith-migration, Property 1: La ruta de archivo se construye con el formato del contrato', () => {
    fc.assert(
      fc.property(
        baseUrlArb,
        identifierArb,
        resourceTypeArb,
        identifierArb,
        (baseUrl, companyId, resourceType, id) =>
          buildFileRoute(baseUrl, companyId, resourceType, id) ===
          `${baseUrl}/file/${companyId}/${resourceType}/${id}/logo`,
      ),
      { numRuns: 100 },
    );
  });
});
