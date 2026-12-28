import * as fc from 'fast-check';
import { getPaymentMethodActions } from './get-payment-method-actions.util';

describe('Visibilidad de acciones de métodos de pago', () => {
  const numRuns = 100;

  it('Feature: payment-methods, Property 7: la visibilidad de acciones depende solo del tipo de método y de los permisos', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        (isGlobal, canUpdate, canDelete, canCloneAccess) => {
          const actions = getPaymentMethodActions(
            { isGlobal },
            { canUpdate, canDelete, canCloneAccess },
          );
          expect(actions.canToggle).toBe(canUpdate);
          expect(actions.canEdit).toBe(!isGlobal && canUpdate);
          expect(actions.canDelete).toBe(!isGlobal && canDelete);
          expect(actions.canClone).toBe(!isGlobal && canCloneAccess);
        },
      ),
      { numRuns },
    );
  });
});
