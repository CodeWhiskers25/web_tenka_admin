export interface User {
    id?: number;
    companyId?: number;
    firstName: string;
    lastName: string;
    middleName: string;
    secondLastName: string;
    phone: string;
    address: string;
    birthDate: string | null;
    documentNumber: string;
    documentType: string;
    isActive?: boolean;
}