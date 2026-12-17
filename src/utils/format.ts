export const NA = "N/A";

function isNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Formats a number, or returns "N/A" for missing/invalid values. Never prints NaN/undefined/null. */
export function formatNumber(value: number | null | undefined, maxDecimals = 1): string {
  if (!isNum(value)) return NA;
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: maxDecimals,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatAmount(
  value: number | null | undefined,
  unit: string,
  maxDecimals = 1,
): string {
  if (!isNum(value)) return NA;
  return `${formatNumber(value, maxDecimals)} ${unit}`;
}

export function formatKcal(value: number | null | undefined): string {
  return formatAmount(isNum(value) ? Math.round(value) : value, "kcal", 0);
}

export function round(value: number, decimals = 0): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** "en:breakfast-cereals" -> "Breakfast cereals" */
export function humanizeTag(tag: string): string {
  const raw = tag.includes(":") ? tag.slice(tag.indexOf(":") + 1) : tag;
  const text = raw.replace(/[-_]+/g, " ").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
