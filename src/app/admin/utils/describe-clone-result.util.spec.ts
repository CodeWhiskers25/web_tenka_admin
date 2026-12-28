import * as fc from 'fast-check';
import { CloneResult } from '../interfaces/clone-result.interface';
import { CatalogKind } from '../type/catalog-kind.type';
import { CatalogPublic } from '../type/catalog-public.type';
import {
  MENU_ACTIVATION_NOTE,
  PAYMENT_METHOD_CLONE_NOTE,
  REUSE_BY_NAME_OR_CODE_NOTE,
} from '../constants/clone-result-notes.constant';
import { describeCloneResult } from './describe-clone-result.util';

const kindArb = fc.constantFrom<CatalogKind>('category', 'product', 'menu', 'payment_method');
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
  })
  .map(({ id, name, isActive, ...rest }) => ({
    ...rest,
    copy: { id, name, isActive } as CatalogPublic,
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

        if (!copy.isActive) {
          expect(message).toContain('inactiva');
        }
        expect(notes.includes(MENU_ACTIVATION_NOTE)).toBe(kind === 'menu' && !copy.isActive);
        expect(notes.includes(REUSE_BY_NAME_OR_CODE_NOTE)).toBe(kind === 'category' || kind === 'product');
        expect(notes.includes(PAYMENT_METHOD_CLONE_NOTE)).toBe(kind === 'payment_method');
      }),
      { numRuns: 200 },
    );
  });

  describe('payment_method', () => {
    const buildResult = (isActive: boolean): CloneResult => ({
      kind: 'payment_method',
      sourceId: 1,
      targetCompanyId: 2,
      targetBranchName: 'Sucursal Norte',
      copy: { id: 9, name: 'Efectivo', isActive } as CatalogPublic,
    });

    it('agrega solo la nota del método de pago cuando la copia está activa', () => {
      expect(describeCloneResult(buildResult(true), true)).toEqual({
        message: 'Se creó la copia "Efectivo" en la sucursal "Sucursal Norte".',
        notes: [PAYMENT_METHOD_CLONE_NOTE],
        showActivate: false,
      });
    });

    it('indica copia inactiva y ofrece activar con permiso de actualización', () => {
      const description = describeCloneResult(buildResult(false), true);

      expect(description.message).toContain('La copia está inactiva.');
      expect(description.notes).toEqual([PAYMENT_METHOD_CLONE_NOTE]);
      expect(description.showActivate).toBeTrue();
    });

    it('no ofrece activar sin permiso de actualización', () => {
      expect(describeCloneResult(buildResult(false), false).showActivate).toBeFalse();
    });
  });
});
