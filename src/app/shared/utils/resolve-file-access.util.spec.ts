import * as fc from 'fast-check';
import { FileAccessInput } from '../interfaces';
import { resolveFileAccess } from './resolve-file-access.util';

const companyIdArb = fc.integer({ min: 1, max: 20 });
const inputArb: fc.Arbitrary<FileAccessInput> = fc.record({
  permissions: fc.record({ C: fc.boolean(), U: fc.boolean(), R: fc.boolean(), D: fc.boolean() }),
  activeCompanyId: fc.option(companyIdArb, { nil: null }),
  ownerCompanyId: companyIdArb,
  hasImage: fc.boolean(),
});

describe('resolveFileAccess', () => {
  it('Feature: image-api-monolith-migration, Property 5: Política de acceso a imágenes', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const { permissions, activeCompanyId, ownerCompanyId, hasImage } = input;
        const isOwner = activeCompanyId !== null && activeCompanyId === ownerCompanyId;
        const result = resolveFileAccess(input);

        expect(result.canRead).toBe(permissions.R);
        expect(result.canUpload).toBe(isOwner && (hasImage ? permissions.U : permissions.C));
        expect(result.canDelete).toBe(isOwner && hasImage && permissions.D);
      }),
      { numRuns: 100 },
    );
  });
});
