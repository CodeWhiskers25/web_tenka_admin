export interface Role {
  id: number;
  name: string;
  level: number;
  description: string;
  isActive: boolean;
  isDelete: boolean;
  companyId: number | null;
  isSystem: boolean;
  editable: boolean;
}
