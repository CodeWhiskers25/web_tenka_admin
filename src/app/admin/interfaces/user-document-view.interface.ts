import { DocumentType } from './document-type.type';

export interface UserDocumentView {
  id: number;
  documentType: DocumentType;
  documentNumber: string;
  firstName: string;
  middleName: string;
  lastName: string;
  secondLastName: string;
}
