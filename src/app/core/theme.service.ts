import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { mediaQuery } from './media-query';
import { STORAGE_PREFIX, browserStorage, readPreference, writePreference } from './storage';

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/** Plain string (not JSON), also read by the inline script in index.html. */
export const THEME_STORAGE_KEY = `${STORAGE_PREFIX}theme`;
/** Browser UI colour per theme (`background` token). */
const THEME_COLOR = { light: '#F9F6F0', dark: '#161412' } as const;

/**
 * System, light or dark appearance via the `dark` class on <html> (Tailwind `darkMode: 'class'`).
 * System by default. The inline script in index.html applies the saved choice before first paint;
 * this service keeps it in sync, follows system changes and saves explicit choices.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = browserStorage(this.document.defaultView);
  private readonly systemDark = mediaQuery(
    this.document.defaultView,
    '(prefers-color-scheme: dark)',
  );

  readonly preference = signal<ThemePreference>(
    readPreference(this.storage, THEME_STORAGE_KEY, THEME_PREFERENCES, 'system'),
  );
  readonly dark = computed(() => {
    const preference = this.preference();
    return preference === 'dark' || (preference === 'system' && this.systemDark());
  });

  constructor() {
    effect(() => {
      const dark = this.dark();
      this.document.documentElement.classList.toggle('dark', dark);
      this.document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? THEME_COLOR.dark : THEME_COLOR.light);
    });
  }

  set(preference: ThemePreference): void {
    this.preference.set(preference);
    writePreference(this.storage, THEME_STORAGE_KEY, preference);
  }

  /** Switches to the opposite of what is on screen. */
  toggle(): void {
    this.set(this.dark() ? 'light' : 'dark');
  }
}
