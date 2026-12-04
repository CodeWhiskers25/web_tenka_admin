import { DocumentType } from './document-type.type';

export interface EmployeeCreateRequest {
  userName: string;
  password: string;
  roleIds: number[];
  document: string;
  documentType: DocumentType;
  firstName: string;
  middleName?: string;
  lastName: string;
  secondLastName?: string;
}
