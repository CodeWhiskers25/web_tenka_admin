export interface OrderVoidActionConfig {
  path: string;
  requiresReason: boolean;
  okText: string;
  okColor: string;
  errorMessage: string;
  confirmMessage: (orderNumber: string) => string;
}
