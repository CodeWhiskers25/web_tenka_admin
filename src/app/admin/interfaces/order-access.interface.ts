export interface OrderAccess {
  canUpdate: boolean;
  canResolveVoid: boolean;
  userName: string | null;
}
