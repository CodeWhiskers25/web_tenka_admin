import { ResourceType } from '../types/resource-type.type';

export function buildFileRoute(
  baseUrl: string,
  companyId: string | number,
  resourceType: ResourceType,
  id: string | number,
): string {
  return `${baseUrl}/file/${companyId}/${resourceType}/${id}/logo`;
}
