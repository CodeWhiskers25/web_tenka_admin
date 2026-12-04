import { Application } from './application.interface';
import { Response } from './response.interface';

export type ApplicationListResponse = Response & { items: Application[] };
