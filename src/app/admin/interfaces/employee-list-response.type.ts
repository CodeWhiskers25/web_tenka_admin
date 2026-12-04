import { Response } from './response.interface';
import { Employee } from './employee.interface';

export type EmployeeListResponse = Response & { employees: Employee[] };
