import { extractCollection } from '../../shared/utils/extract-collection.util';
import { normalizeClonedFromId } from './normalize-cloned-from-id.util';

export function normalizeCollectionClonedFromId<
  K extends string,
  T extends { clonedFromId?: number | null },
  R extends Record<K, T[]>,
>(resp: R, key: K): R {
  const items = extractCollection<T>(resp, key).map((item) => normalizeClonedFromId(item));
  return { ...resp, [key]: items };
}
