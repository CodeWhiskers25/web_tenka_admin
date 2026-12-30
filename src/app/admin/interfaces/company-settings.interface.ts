import { CompanyTax } from './company-tax.interface';
import { InvoiceConfig } from './invoice-config.interface';

export interface CompanySettings {
  companyId: number;
  openingTime: string;
  closingTime: string;
  ownDelivery: boolean;
  currency: string;
  maxUsers: number;
  orderStartNumber: number;
  tableRequired: boolean;
  invoiceConfig: InvoiceConfig;
  taxes: CompanyTax[];
}
