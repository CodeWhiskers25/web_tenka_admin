import { HttpErrorResponse } from '@angular/common/http';
import * as fc from 'fast-check';

import { toImageCheckResult } from './to-image-check-result.util';

const runs = { numRuns: 100 };

const errorStatusArb = fc.integer({ min: 0, max: 599 });
const nonNotFoundStatusArb = errorStatusArb.filter((status) => status !== 404);

const nonHttpErrorArb = fc.oneof(
  fc.string().map((message) => new Error(message)),
  fc.string().map((name) => ({ name, message: 'Timeout has occurred' })),
  fc.string(),
  fc.integer(),
  fc.constant(null),
  fc.constant(undefined),
  fc.record({ status: fc.constant(404) }),
);

describe('toImageCheckResult', () => {
  it('Feature: image-api-monolith-migration, Property 3: Clasificación del resultado de la consulta de imagen (404 devuelve false)', () => {
    fc.assert(
      fc.property(fc.webUrl(), (url) => toImageCheckResult(new HttpErrorResponse({ status: 404, url })) === false),
      runs,
    );
  });

  it('Feature: image-api-monolith-migration, Property 3: Clasificación del resultado de la consulta de imagen (otro estado devuelve null)', () => {
    fc.assert(
      fc.property(nonNotFoundStatusArb, (status) => toImageCheckResult(new HttpErrorResponse({ status })) === null),
      runs,
    );
  });

  it('Feature: image-api-monolith-migration, Property 3: Clasificación del resultado de la consulta de imagen (errores no HTTP y timeouts devuelven null)', () => {
    fc.assert(
      fc.property(nonHttpErrorArb, (error) => toImageCheckResult(error) === null),
      runs,
    );
  });
});
