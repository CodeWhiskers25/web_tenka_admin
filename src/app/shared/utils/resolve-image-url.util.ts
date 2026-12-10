import { environment } from '../../../environments/environment';

export function resolveImageUrl(
  url: string | null | undefined,
  baseUrl: string = environment.baseUrl,
): string | null {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  if (url.startsWith('/')) {
    const origin = new URL(baseUrl, window.location.origin).origin;
    return `${origin}${url}`;
  }
  return url;
}
