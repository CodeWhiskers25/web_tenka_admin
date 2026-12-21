const MAX_GROUP_NAME_LENGTH = 100;

export function validateGroupName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return 'El nombre es requerido';
  }
  if (trimmed.length > MAX_GROUP_NAME_LENGTH) {
    return 'El nombre no puede exceder 100 caracteres';
  }
  return null;
}
