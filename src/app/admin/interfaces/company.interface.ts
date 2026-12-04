export interface Company {
    id: number;
    parentId: number | null;
    document: string;
    name: string;
    description: string;
    address: string;
    phone: string;
    documentLegalRepresentative: string;
    latitude: number | null;
    longitude: number | null;
    logoUrl: string | null;
    isActive: boolean;
}
