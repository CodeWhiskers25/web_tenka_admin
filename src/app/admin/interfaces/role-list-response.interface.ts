import { Response } from './response.interface';
import { Role } from './role.interface';

export type RoleListResponse = Response & { applications: Role[] };
