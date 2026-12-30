/**
 * STAGE — Pure preference, persistence and recent-activity helpers.
 * Shared by Android (AsyncStorage) and Web (localStorage) so both platforms
 * resolve themes, saved items and recent searches identically.
 */

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedThemeMode = 'light' | 'dark';

export function parseThemePreference(
  raw: string | null | undefined
): ThemePreference {
  if (raw === 'system' || raw === 'light' || raw === 'dark') {
    return raw;
  }
  // Legacy web values
  if (raw === 'daylight') return 'light';
  if (raw === 'night') return 'dark';
  return 'system';
}

export function resolveThemePreference(
  preference: ThemePreference,
  systemScheme: string | null | undefined
): ResolvedThemeMode {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return systemScheme === 'light' ? 'light' : 'dark';
}

export function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is string => typeof item === 'string' && item.length > 0
    );
  } catch {
    return [];
  }
}

export function serializeStringArray(items: readonly string[]): string {
  return JSON.stringify(items);
}

export function toggleId(items: readonly string[], id: string): string[] {
  return items.includes(id)
    ? items.filter((item) => item !== id)
    : [...items, id];
}

export function recordRecentTerm(
  items: readonly string[],
  term: string,
  max = 6
): string[] {
  const clean = term.trim();
  if (clean.length < 2) return [...items];
  return [
    clean,
    ...items.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
  ].slice(0, max);
}

export function recordRecentId(
  items: readonly string[],
  id: string,
  max = 8
): string[] {
  if (!id) return [...items];
  return [id, ...items.filter((item) => item !== id)].slice(0, max);
}
