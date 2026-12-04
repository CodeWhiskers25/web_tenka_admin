export function normalizeClonedFromId<T extends { clonedFromId?: number | null }>(
  item: T,
): T & { clonedFromId: number | null } {
  return { ...item, clonedFromId: item.clonedFromId ?? null };
}
