import { TestBed } from '@angular/core/testing';
import { UserService } from '../../../admin/services/user-service';
import { ResourceType } from '../../types/resource-type.type';
import { getFileModule } from '../../utils/get-file-module.util';
import { buildPermissions } from '../build-permissions';
export const grantFilePermissions = (resourceType: ResourceType, types: string[]): void =>
  TestBed.inject(UserService).permissions.set(
    buildPermissions({ [getFileModule(resourceType)]: types }),
  );
