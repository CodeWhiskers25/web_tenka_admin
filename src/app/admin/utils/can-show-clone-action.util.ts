import { Permission } from '../interfaces/permission.interface';
import { CatalogKind } from '../type/catalog-kind.type';
import { CATALOG_CLONE_MODULE } from '../constants/catalog-clone-module.constant';

export function canShowCloneAction(
  permissions: Permission[],
  kind: CatalogKind,
  branchCount: number,
): boolean {
  const moduleName = CATALOG_CLONE_MODULE[kind];
  const hasCreate = permissions.some(
    (permission) => permission.module === moduleName && permission.type.includes('C'),
  );
  return hasCreate && branchCount >= 1;
}
