import { HttpContextToken } from '@angular/common/http';

export const ERROR_FALLBACK_MESSAGE = new HttpContextToken<string | null>(() => null);
