import * as fc from 'fast-check';
import { resolveImageUrl } from './resolve-image-url.util';

const baseUrlArb = fc.oneof(
  fc.webUrl({ validSchemes: ['http', 'https'], withQueryParameters: false, withFragments: false }),
  fc.webPath().map((path) => `/${path.replace(/^\/+/, '')}`),
);
const absoluteUrlArb = fc.webUrl({ validSchemes: ['http', 'https'] });
const rootRelativeUrlArb = fc.webPath().map((path) => `/${path.replace(/^\/+/, '')}`);
const emptyArb = fc.constantFrom<string | null | undefined>('', null, undefined);

describe('resolveImageUrl', () => {
  it('Feature: image-api-monolith-migration, Property 2: Resolución de la URL de imagen (absoluta)', () => {
    fc.assert(
      fc.property(absoluteUrlArb, baseUrlArb, (url, baseUrl) => resolveImageUrl(url, baseUrl) === url),
      { numRuns: 100 },
    );
  });

  it('Feature: image-api-monolith-migration, Property 2: Resolución de la URL de imagen (relativa a la raíz)', () => {
    fc.assert(
      fc.property(
        rootRelativeUrlArb,
        baseUrlArb,
        (url, baseUrl) =>
          resolveImageUrl(url, baseUrl) === `${new URL(baseUrl, window.location.origin).origin}${url}`,
      ),
      { numRuns: 100 },
    );
  });

  it('Feature: image-api-monolith-migration, Property 2: Resolución de la URL de imagen (vacía)', () => {
    fc.assert(
      fc.property(emptyArb, baseUrlArb, (url, baseUrl) => resolveImageUrl(url, baseUrl) === null),
      { numRuns: 100 },
    );
  });
});
