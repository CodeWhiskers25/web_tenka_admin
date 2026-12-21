export function validateSelectionLimits(
  min: unknown,
  max: unknown,
  activeOptionCount: number,
): string | null {
  if (!Number.isInteger(min) || (min as number) < 0) {
    return 'La selección mínima debe ser un entero mayor o igual a 0';
  }
  if (!Number.isInteger(max) || (max as number) < 1) {
    return 'La selección máxima debe ser un entero mayor o igual a 1';
  }
  if ((max as number) < (min as number)) {
    return 'La selección máxima no puede ser menor que la mínima';
  }
  if ((min as number) > activeOptionCount) {
    return 'La selección mínima no puede superar la cantidad de opciones activas del grupo';
  }
  return null;
}
