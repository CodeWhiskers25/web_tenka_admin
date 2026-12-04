export interface Menu {
  id: number;
  companyId: number;
  name: string;
  description?: string;
  isActive: boolean;
  clonedFromId: number | null;
}
