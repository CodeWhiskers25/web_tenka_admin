import { Company } from "../interfaces/company.interface";
import { Branch } from "../interfaces/branch.interface";
import { CompanyOption } from "../type/company-option.type";

export abstract class CompanyOptionMapper {
    static fromCompany(c: Company): CompanyOption {
        return {
            companyId: c.id,
            name: c.name,
            logoUrl: c.logoUrl,
            isMain: true,
        };
    }

    static fromBranch(b: Branch): CompanyOption {
        return {
            companyId: b.id ?? 0,
            name: b.name,
            logoUrl: b.logoUrl,
            isMain: false,
        };
    }
}
