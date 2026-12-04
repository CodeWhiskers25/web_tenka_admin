export interface UserProfileI {
  id: number | string;
  userName: string;
  companyId: number | string;
  [key: string]: unknown;
}
