/**
 * Every key LORE writes starts with this prefix. Only application preferences are stored
 * (theme, language, motion): never emotions, questions or Play interactions.
 */
export const STORAGE_PREFIX = 'lore-';

/** localStorage, or undefined when the browser blocks it (some private modes and embedded views). */
export function browserStorage(view: Window | null): Storage | undefined {
  try {
    return view?.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return allowed.includes(value as T);
}

/** Reads a plain-string preference; anything missing or unknown gives the fallback. */
export function readPreference<T extends string>(
  storage: Storage | undefined,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  try {
    const value = storage?.getItem(key);
    return oneOf(value, allowed) ? value : fallback;
  } catch {
    return fallback;
  }
}

/** Saves a plain-string preference (also read by the inline script in index.html). */
export function writePreference(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Blocked or full: the choice lasts for this page view.
  }
}
