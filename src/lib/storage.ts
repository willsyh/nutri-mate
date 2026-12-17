/**
 * Persistence boundary. The app store only talks to a StorageAdapter, so
 * swapping localStorage for a database/API later means writing a new
 * adapter, not touching components.
 */
export interface StorageAdapter {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
}

const PREFIX = "nutrimate:v1:";

export const localStorageAdapter: StorageAdapter = {
  get<T>(key: string): T | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  },
  set<T>(key: string, value: T) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Quota exceeded or storage disabled (private mode): keep working in memory.
    }
  },
  remove(key: string) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
  },
};

export const STORAGE_KEYS = {
  profile: "profile",
  meals: "meals",
  goal: "goal",
  weights: "weights",
  dailyLogs: "dailyLogs",
  recentProducts: "recentProducts",
  recentSearches: "recentSearches",
} as const;
