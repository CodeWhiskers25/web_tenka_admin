import { ProductModifier } from '../../admin/interfaces/product-modifier.interface';

export function normalizeModifiers<T extends { modifiers?: ProductModifier[] }>(
  item: T,
): T & { modifiers: ProductModifier[] } {
  return { ...item, modifiers: Array.isArray(item.modifiers) ? item.modifiers : [] };
}
