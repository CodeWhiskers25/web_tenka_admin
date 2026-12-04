export function extractCollection<T>(resp: unknown, key: string): T[] {
  const value = (resp as Record<string, unknown> | null | undefined)?.[key];
  return Array.isArray(value) ? (value as T[]) : [];
}
