export function steamPortraitUrl(appId: string): string | null {
  return /^\d{1,10}$/.test(appId) ? `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/library_600x900.jpg` : null;
}
/** Check before saving; missing portraits must not block a valid header import. */
export async function preferredSteamCover(appId: string, header: string | null, request: typeof fetch = fetch): Promise<string | null> {
  const portrait = steamPortraitUrl(appId);
  if (!portrait) return header;
  try {
    const response = await request(portrait, { signal: AbortSignal.timeout(8000), redirect: 'manual' });
    const valid = response.ok && response.headers.get('content-type')?.toLowerCase().startsWith('image/');
    await response.body?.cancel();
    return valid ? portrait : header;
  } catch { return header; }
}
