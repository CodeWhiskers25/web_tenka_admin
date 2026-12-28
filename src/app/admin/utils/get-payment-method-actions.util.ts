import { PaymentMethod } from '../interfaces/payment-method.interface';
import { PaymentMethodAccess } from '../interfaces/payment-method-access.interface';
import { PaymentMethodActions } from '../interfaces/payment-method-actions.interface';

export const getPaymentMethodActions = (
  method: Pick<PaymentMethod, 'isGlobal'>,
  access: PaymentMethodAccess,
): PaymentMethodActions => {
  const isOwn = !method.isGlobal;
  return {
    canToggle: access.canUpdate,
    canEdit: isOwn && access.canUpdate,
    canDelete: isOwn && access.canDelete,
    canClone: isOwn && access.canCloneAccess,
  };
};
