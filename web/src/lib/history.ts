const STORAGE_KEY = 'fas:digital-business-card:view-history';
const MAX_ENTRIES = 40;

export type HistoryEntry = {
  id: string;
  displayName: string;
  headline: string;
  company: string;
  photo: string;
  viewedAt: number;
};

function readRaw(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is HistoryEntry => {
        if (!item || typeof item !== 'object') return false;
        const row = item as Record<string, unknown>;
        return typeof row.id === 'string' && typeof row.displayName === 'string';
      })
      .map((item) => ({
        id: item.id,
        displayName: String(item.displayName).slice(0, 120),
        headline: typeof item.headline === 'string' ? item.headline.slice(0, 120) : '',
        company: typeof item.company === 'string' ? item.company.slice(0, 120) : '',
        photo: typeof item.photo === 'string' ? item.photo.slice(0, 40_000) : '',
        viewedAt: typeof item.viewedAt === 'number' ? item.viewedAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

function writeRaw(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // Storage full or unavailable — ignore.
  }
}

export function listHistory(): HistoryEntry[] {
  return readRaw().sort((a, b) => b.viewedAt - a.viewedAt);
}

export function recordHistoryView(entry: Omit<HistoryEntry, 'viewedAt'> & { viewedAt?: number }): void {
  // Keep history tiny: never persist large profile data-URLs in localStorage.
  const photo =
    typeof entry.photo === 'string' &&
    entry.photo.startsWith('data:image/') &&
    entry.photo.length <= 8_000
      ? entry.photo
      : '';
  const next: HistoryEntry = {
    id: entry.id,
    displayName: entry.displayName.trim() || 'Card',
    headline: entry.headline.trim(),
    company: entry.company.trim(),
    photo,
    viewedAt: entry.viewedAt ?? Date.now(),
  };
  const rest = readRaw().filter((item) => item.id !== next.id);
  writeRaw([next, ...rest]);
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

export function removeHistoryEntry(id: string): void {
  writeRaw(readRaw().filter((item) => item.id !== id));
}

export function filterHistory(entries: HistoryEntry[], query: string): HistoryEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  return entries.filter(
    (entry) =>
      entry.displayName.toLowerCase().includes(needle) ||
      entry.company.toLowerCase().includes(needle),
  );
}
