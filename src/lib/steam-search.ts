export interface SteamSearchItem {
  id: number | string;
  name?: string;
}

export interface SteamMovieSources {
  hls_h264?: string;
  mp4?: { max?: string; "480"?: string } | null;
  webm?: { max?: string; "480"?: string } | null;
}

/** Remove store/platform metadata without damaging names such as Counter-Strike: Global Offensive. */
export function cleanSteamGameTitle(value: string): string {
  let title = value.replace(/[™®©]/g, "").normalize("NFKC");
  title = title
    .replace(/[\[(]\s*(?:steam\s*(?:cd[\s-]*)?key|steam\s*offline|cd[\s-]*key|global|worldwide|region\s*free|pc|offline)\s*[\])]/gi, " ")
    .replace(/\bsteam\s*(?:cd[\s-]*)?key\b/gi, " ")
    .replace(/\bsteam\s*offline\b/gi, " ")
    .replace(/\bcd[\s-]*key\b/gi, " ");
  title = title.replace(/\s*(?:[-–—|:]\s*)?(?:global|worldwide|region\s*free)\s*$/i, "");
  return title.replace(/\s+/g, " ").replace(/\s*[-–—|]\s*$/g, "").trim();
}

export function normalizeSteamGameTitle(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/&/g, " and ")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim();
}

/** Exact normalized matching avoids attaching media from a sequel, DLC, or similarly named game. */
export function findExactSteamAppId(productTitle: string, items: SteamSearchItem[]): string | null {
  const wanted = normalizeSteamGameTitle(cleanSteamGameTitle(productTitle));
  if (!wanted) return null;
  const match = items.find((item) => normalizeSteamGameTitle(item.name ?? "") === wanted && /^\d{1,10}$/.test(String(item.id)));
  return match ? String(match.id) : null;
}

export function preferredSteamMovieUrl(movie: SteamMovieSources): string | null {
  return movie.mp4?.max ?? movie.mp4?.["480"] ?? movie.webm?.max ?? movie.webm?.["480"] ?? movie.hls_h264 ?? null;
}
