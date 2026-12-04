import { CLONE_SCOPE_TEXT } from '../constants/clone-scope-text.constant';
import { CatalogKind } from '../type/catalog-kind.type';

export function getCloneScopeText(kind: string): string | null {
  return Object.prototype.hasOwnProperty.call(CLONE_SCOPE_TEXT, kind)
    ? CLONE_SCOPE_TEXT[kind as CatalogKind]
    : null;
}
