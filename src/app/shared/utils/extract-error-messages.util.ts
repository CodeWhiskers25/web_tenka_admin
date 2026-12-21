function readMessage(entry: unknown): string | null {
  const msg = (entry as { msg?: unknown } | null)?.msg;
  return typeof msg === 'string' ? msg : null;
}

export function extractErrorMessages(error: unknown): string[] {
  if (Array.isArray(error)) {
    return error.map(readMessage).filter((msg): msg is string => msg !== null);
  }
  const single = readMessage(error);
  if (single !== null) {
    return [single];
  }
  const nested = (error as { error?: unknown } | null)?.error;
  return nested === undefined || nested === null ? [] : extractErrorMessages(nested);
}
