export interface FileAccessInput {
  permissions: { C: boolean; U: boolean; R: boolean; D: boolean };
  activeCompanyId: number | null;
  ownerCompanyId: number;
  hasImage: boolean;
}
