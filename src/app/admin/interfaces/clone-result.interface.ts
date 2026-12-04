import { CatalogKind } from '../type/catalog-kind.type';
import { CatalogPublic } from '../type/catalog-public.type';

export interface CloneResult {
  kind: CatalogKind;
  sourceId: number;
  targetCompanyId: number;
  targetBranchName: string;
  copy: CatalogPublic;
}
