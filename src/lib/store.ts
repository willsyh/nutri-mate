"use client";

import { useSyncExternalStore } from "react";

import type { ProductSummary } from "@/types/product";
import type {
  DailyLog,
  GoalSettings,
  MealEntry,
  UserProfile,
  WeightEntry,
} from "@/types/user";
import { todayKey } from "@/utils/dates";

import { localStorageAdapter, STORAGE_KEYS, type StorageAdapter } from "./storage";

/**
 * App state, persisted through a StorageAdapter (localStorage for the MVP).
 * Daily nutrition totals are derived from meals rather than stored, so they
 * can never drift out of sync with the meal list.
 */
export interface AppState {
  hydrated: boolean;
  profile: UserProfile | null;
  meals: MealEntry[];
  goal: GoalSettings | null;
  weights: WeightEntry[];
  dailyLogs: Record<string, DailyLog>;
  recentProducts: ProductSummary[];
  recentSearches: string[];
}

const INITIAL_STATE: AppState = {
  hydrated: false,
  profile: null,
  meals: [],
  goal: null,
  weights: [],
  dailyLogs: {},
  recentProducts: [],
  recentSearches: [],
};

const storage: StorageAdapter = localStorageAdapter;

let state: AppState = INITIAL_STATE;
const listeners = new Set<() => void>();

function load(): AppState {
  return {
    hydrated: true,
    profile: storage.get<UserProfile>(STORAGE_KEYS.profile),
    meals: storage.get<MealEntry[]>(STORAGE_KEYS.meals) ?? [],
    goal: storage.get<GoalSettings>(STORAGE_KEYS.goal),
    weights: storage.get<WeightEntry[]>(STORAGE_KEYS.weights) ?? [],
    dailyLogs: storage.get<Record<string, DailyLog>>(STORAGE_KEYS.dailyLogs) ?? {},
    recentProducts: storage.get<ProductSummary[]>(STORAGE_KEYS.recentProducts) ?? [],
    recentSearches: storage.get<string[]>(STORAGE_KEYS.recentSearches) ?? [],
  };
}

function ensureLoaded() {
  if (!state.hydrated && typeof window !== "undefined") state = load();
}

type PersistedKey = Exclude<keyof AppState, "hydrated">;

function update(patch: Partial<Omit<AppState, "hydrated">>) {
  ensureLoaded();
  state = { ...state, ...patch };
  for (const key of Object.keys(patch) as PersistedKey[]) {
    const value = state[key];
    if (value === null) storage.remove(STORAGE_KEYS[key]);
    else storage.set(STORAGE_KEYS[key], value);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("nutrimate:v1:")) {
      state = load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  ensureLoaded();
  return state;
}

function getServerSnapshot() {
  return INITIAL_STATE;
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export const actions = {
  saveProfile(profile: UserProfile) {
    update({ profile });
    if (profile.weightKg) actions.logWeight(profile.weightKg, todayKey(), { syncProfile: false });
  },

  addMeal(entry: Omit<MealEntry, "id" | "createdAt">) {
    ensureLoaded();
    const meal: MealEntry = { ...entry, id: uid(), createdAt: new Date().toISOString() };
    update({ meals: [...state.meals, meal] });
    return meal;
  },

  removeMeal(id: string) {
    ensureLoaded();
    update({ meals: state.meals.filter((m) => m.id !== id) });
  },

  saveGoal(goal: GoalSettings) {
    update({ goal });
  },

  logWeight(weightKg: number, date = todayKey(), opts: { syncProfile?: boolean } = {}) {
    ensureLoaded();
    const weights = [...state.weights.filter((w) => w.date !== date), { date, weightKg }].sort(
      (a, b) => a.date.localeCompare(b.date),
    );
    const latest = weights.at(-1);
    const patch: Partial<AppState> = { weights };
    if (opts.syncProfile !== false && state.profile && latest?.date === date) {
      patch.profile = { ...state.profile, weightKg };
    }
    update(patch);
  },

  removeWeight(date: string) {
    ensureLoaded();
    update({ weights: state.weights.filter((w) => w.date !== date) });
  },

  updateDailyLog(date: string, patch: Partial<DailyLog>) {
    ensureLoaded();
    const current = state.dailyLogs[date] ?? { waterMl: 0, steps: 0 };
    update({ dailyLogs: { ...state.dailyLogs, [date]: { ...current, ...patch } } });
  },

  rememberProduct(product: ProductSummary) {
    ensureLoaded();
    const rest = state.recentProducts.filter((p) => p.barcode !== product.barcode);
    update({ recentProducts: [product, ...rest].slice(0, 12) });
  },

  rememberSearch(query: string) {
    ensureLoaded();
    const q = query.trim();
    if (q.length < 2) return;
    const rest = state.recentSearches.filter((s) => s.toLowerCase() !== q.toLowerCase());
    update({ recentSearches: [q, ...rest].slice(0, 8) });
  },

  clearRecentSearches() {
    update({ recentSearches: [] });
  },

  resetAll() {
    update({
      profile: null,
      meals: [],
      goal: null,
      weights: [],
      dailyLogs: {},
      recentProducts: [],
      recentSearches: [],
    });
  },
};
