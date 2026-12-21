import { CreateAssignmentBody } from './create-assignment-body.interface';

export type UpdateAssignmentBody = Partial<Pick<CreateAssignmentBody, 'minSelection' | 'maxSelection'>>;
