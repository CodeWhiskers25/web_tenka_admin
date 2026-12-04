export function isCloned(item: { clonedFromId?: number | null }): boolean {
  return item.clonedFromId !== null && item.clonedFromId !== undefined;
}
