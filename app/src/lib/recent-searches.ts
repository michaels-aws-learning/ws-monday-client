import { useCallback, useSyncExternalStore } from "react";

/*
 * Recent searches, kept in this browser's localStorage. Each search surface
 * keeps its own list under its own key (e.g. "global" for the top search bar,
 * "screener" for the stock screener).
 */

export type RecentSearch = {
  /** The text that was searched for. */
  query: string;
  /** Set when the search ended on a specific asset. */
  symbol?: string;
  name?: string;
  exchange?: string;
  /** When the search was made (ms since epoch). */
  at: number;
};

export const RECENT_SEARCH_LIMIT = 8;
/** Shared by the top search bar and the search results page. */
export const GLOBAL_RECENT_SEARCHES = "global";
export const SCREENER_RECENT_SEARCHES = "screener";
const storageKey = (key: string) => `ws-monday-recent-searches:${key}`;
const EMPTY: RecentSearch[] = [];

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

// Parsed lists by raw JSON, so useSyncExternalStore gets a stable snapshot.
const cache = new Map<string, { raw: string | null; items: RecentSearch[] }>();

const parse = (raw: string | null): RecentSearch[] => {
  if (!raw) return EMPTY;
  try {
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) return EMPTY;
    return stored
      .filter(
        (item): item is RecentSearch =>
          typeof item === "object" && item !== null && typeof item.query === "string" && item.query.trim() !== "",
      )
      .slice(0, RECENT_SEARCH_LIMIT);
  } catch {
    return EMPTY;
  }
};

const read = (key: string): RecentSearch[] => {
  const fullKey = storageKey(key);
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(fullKey);
  } catch {
    // Storage unavailable (privacy mode, blocked): behave as empty.
  }
  const cached = cache.get(fullKey);
  if (cached && cached.raw === raw) return cached.items;
  const items = parse(raw);
  cache.set(fullKey, { raw, items });
  return items;
};

const write = (key: string, items: RecentSearch[]) => {
  try {
    if (items.length) localStorage.setItem(storageKey(key), JSON.stringify(items));
    else localStorage.removeItem(storageKey(key));
  } catch {
    // Quota exceeded or storage blocked: recent searches are best-effort.
  }
  emit();
};

/** Same asset, or the same free-text search (case-insensitive). */
const sameSearch = (a: Pick<RecentSearch, "query" | "symbol">, b: Pick<RecentSearch, "query" | "symbol">) =>
  a.symbol || b.symbol ? a.symbol === b.symbol : a.query.trim().toLowerCase() === b.query.trim().toLowerCase();

export const addRecentSearch = (key: string, search: Omit<RecentSearch, "at">) => {
  const query = search.query.trim();
  if (!query) return;
  const entry: RecentSearch = { ...search, query, at: Date.now() };
  const rest = read(key).filter((item) => !sameSearch(item, entry));
  write(key, [entry, ...rest].slice(0, RECENT_SEARCH_LIMIT));
};

export const removeRecentSearch = (key: string, search: RecentSearch) =>
  write(
    key,
    read(key).filter((item) => !sameSearch(item, search)),
  );

export const clearRecentSearches = (key: string) => write(key, EMPTY);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Keep other tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(storageKey(""))) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
};

export const useRecentSearches = (key: string) => {
  const items = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY,
  );
  const add = useCallback((search: Omit<RecentSearch, "at">) => addRecentSearch(key, search), [key]);
  const remove = useCallback((search: RecentSearch) => removeRecentSearch(key, search), [key]);
  const clear = useCallback(() => clearRecentSearches(key), [key]);
  return { items, add, remove, clear };
};
