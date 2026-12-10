import * as fc from 'fast-check';
import { isSupportedImageType } from './is-supported-image-type.util';

const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];

describe('isSupportedImageType', () => {
  it('Feature: image-api-monolith-migration, Property 6: Validación del tipo de archivo (tipos soportados devuelven true)', () => {
    fc.assert(
      fc.property(fc.constantFrom(...supportedTypes), (mimeType) => isSupportedImageType(mimeType) === true),
      { numRuns: 100 },
    );
  });

  it('Feature: image-api-monolith-migration, Property 6: Validación del tipo de archivo (true si y solo si es jpeg, png o webp)', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.string(), fc.constantFrom(...supportedTypes, 'image/gif', 'image/svg+xml', 'IMAGE/PNG', 'application/pdf')),
        (mimeType) => isSupportedImageType(mimeType) === supportedTypes.includes(mimeType),
      ),
      { numRuns: 100 },
    );
  });
});
