import { CatalogKind } from '../type/catalog-kind.type';

export function shouldShowMissingImageNotice(
  kind: CatalogKind,
  cloneStatus: number | null,
  imageStatus: number | null,
): boolean {
  return kind === 'product' && cloneStatus === 201 && imageStatus === 404;
}
