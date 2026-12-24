export function getModifierQuantity(quantities: Record<number, number>, modifierId: number): number {
  return quantities[modifierId] ?? 0;
}
