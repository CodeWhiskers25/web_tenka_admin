export function toSentenceCase(value: string): string {
  const text = value.trim().toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
