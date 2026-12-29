import { OrderVoidDecision } from '../type/order-void-decision.type';
import { OrderUser } from './order-user.interface';
export interface OrderVoidRequest {
  reason: string;
  requestedBy: OrderUser;
  requestedAt: string;
  decision: OrderVoidDecision;
  reviewedBy: OrderUser | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
}
