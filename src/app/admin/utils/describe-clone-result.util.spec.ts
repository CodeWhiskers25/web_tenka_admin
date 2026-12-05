import * as fc from 'fast-check';
import { CloneResult } from '../interfaces/clone-result.interface';
import { CatalogKind } from '../type/catalog-kind.type';
import { CatalogPublic } from '../type/catalog-public.type';
import {
  MENU_ACTIVATION_NOTE,
  REUSE_BY_NAME_OR_CODE_NOTE,
} from '../constants/clone-result-notes.constant';
import { describeCloneResult } from './describe-clone-result.util';

const kindArb = fc.constantFrom<CatalogKind>('category', 'product', 'menu');
const textArb = fc.string({ minLength: 1, maxLength: 30 });

const cloneResultArb: fc.Arbitrary<CloneResult> = fc
  .record({
    kind: kindArb,
    sourceId: fc.integer({ min: 1, max: 10000 }),
    targetCompanyId: fc.integer({ min: 1, max: 10000 }),
    targetBranchName: textArb,
    id: fc.integer({ min: 1, max: 10000 }),
    name: textArb,
    isActive: fc.boolean(),
    clonedFromId: fc.option(fc.integer({ min: 1, max: 10000 }), { nil: null }),
  })
  .map(({ id, name, isActive, clonedFromId, ...rest }) => ({
    ...rest,
    copy: { id, name, isActive, clonedFromId } as CatalogPublic,
  }));

describe('describeCloneResult', () => {
  it('Feature: catalog-clone-to-branches, Property 14: Descripción del resultado del clonado', () => {
    fc.assert(
      fc.property(cloneResultArb, fc.boolean(), (result, canUpdate) => {
        const { message, notes, showActivate } = describeCloneResult(result, canUpdate);
        const { copy, kind, targetBranchName } = result;

        expect(message).toContain(copy.name);
        expect(message).toContain(targetBranchName);
        expect(showActivate).toBe(copy.isActive === false && canUpdate);

        if (copy.isActive && 'clonedFromId' in copy && copy.clonedFromId === null) {
          expect(message).toContain('reutilizó un elemento ya existente');
          expect(showActivate).toBeFalse();
        }
        if (!copy.isActive) {
          expect(message).toContain('inactiva');
        }
        expect(notes.includes(MENU_ACTIVATION_NOTE)).toBe(kind === 'menu' && !copy.isActive);
        expect(notes.includes(REUSE_BY_NAME_OR_CODE_NOTE)).toBe(kind !== 'menu');
      }),
      { numRuns: 200 },
    );
  });
});
