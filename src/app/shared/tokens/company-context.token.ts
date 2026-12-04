import { HttpContextToken } from '@angular/common/http';

export const COMPANY_CONTEXT = new HttpContextToken<boolean>(() => false);
