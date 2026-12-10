import { ResourceType } from '../types/resource-type.type';

export function getFileModule(
  resourceType: ResourceType,
): `${ResourceType}_file` {
  return `${resourceType}_file`;
}
