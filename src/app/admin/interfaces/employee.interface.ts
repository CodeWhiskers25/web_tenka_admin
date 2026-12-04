export interface Employee {
  authId: number;
  userName: string;
  document: string;
  companyName: string;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  secondLastName?: string | null;
  fullName: string;
  roleNames: string;
  isActive: boolean;
}
