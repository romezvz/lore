import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { mediaQuery } from './media-query';
import { STORAGE_PREFIX, browserStorage, readPreference, writePreference } from './storage';

export const MOTION_PREFERENCES = ['system', 'reduced'] as const;
export type MotionPreference = (typeof MOTION_PREFERENCES)[number];

/** Plain string (not JSON), also read by the inline script in index.html. */
export const MOTION_STORAGE_KEY = `${STORAGE_PREFIX}motion`;

/**
 * Motion: follow the system accessibility setting, or always reduce. When reduced, the
 * `reduce-motion` class on <html> stops decorative CSS animation, and the Play experiences
 * drop automatic movement (they still answer the user's input).
 */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = browserStorage(this.document.defaultView);
  private readonly systemReduced = mediaQuery(
    this.document.defaultView,
    '(prefers-reduced-motion: reduce)',
  );

  readonly preference = signal<MotionPreference>(
    readPreference(this.storage, MOTION_STORAGE_KEY, MOTION_PREFERENCES, 'system'),
  );
  readonly reduced = computed(() => this.preference() === 'reduced' || this.systemReduced());

  constructor() {
    effect(() => this.document.documentElement.classList.toggle('reduce-motion', this.reduced()));
  }

  set(preference: MotionPreference): void {
    this.preference.set(preference);
    writePreference(this.storage, MOTION_STORAGE_KEY, preference);
  }
}
