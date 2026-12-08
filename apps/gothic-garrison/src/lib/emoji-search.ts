// Emoji search for the custom-nation flag picker. The Unicode emoji list
// (unicode-emoji-json, MIT) is bundled — no CDN — so search works offline. It's
// loaded on demand so it stays out of the main bundle.

export interface EmojiEntry {
  emoji: string;
  /** Lower-cased Unicode name, e.g. "wolf", "flag france". */
  name: string;
}

type RawEmojiData = Record<string, { name: string; group: string }>;

/** Build the search index from the raw data. Skin-tone/hair components are left out. */
export function buildEmojiIndex(data: RawEmojiData): EmojiEntry[] {
  return Object.entries(data)
    .filter(([, v]) => v.group !== 'Component')
    .map(([emoji, v]) => ({ emoji, name: v.name.toLowerCase().replace(/[:,]/g, '') }));
}

let indexPromise: Promise<EmojiEntry[]> | null = null;

export function loadEmojiIndex(): Promise<EmojiEntry[]> {
  indexPromise ??= import('unicode-emoji-json/data-by-emoji.json').then((m) =>
    buildEmojiIndex(m.default as RawEmojiData),
  );
  return indexPromise;
}

/**
 * Entries whose name contains every word of the query. Ranked: exact name,
 * then names starting with the query, then a word starting with it, then
 * anything else — ties keep Unicode order (which groups related emoji).
 */
export function searchEmoji(index: readonly EmojiEntry[], query: string, limit = 48): EmojiEntry[] {
  const q = query.trim().toLowerCase().replace(/[:,]/g, '');
  if (!q) return [];
  const words = q.split(/\s+/);
  const rank = (name: string) => {
    if (name === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.split(' ').some((w) => w.startsWith(words[0]))) return 2;
    return 3;
  };
  return index
    .filter((e) => words.every((w) => e.name.includes(w)))
    .map((e, i) => ({ e, r: rank(e.name), i }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.e);
}
