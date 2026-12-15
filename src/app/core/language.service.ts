import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { DICTIONARIES, LANGS, Lang } from '../content/ui';
import { STORAGE_PREFIX, browserStorage, readPreference, writePreference } from './storage';

/** Plain string (not JSON), also read by the inline script in index.html. */
export const LANG_STORAGE_KEY = `${STORAGE_PREFIX}lang`;

/**
 * Interface language: English by default, Spanish and Catalan on request. The choice is saved and
 * applies instantly, without a reload: the question on screen changes language in place.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = browserStorage(this.document.defaultView);

  readonly lang = signal<Lang>(readPreference(this.storage, LANG_STORAGE_KEY, LANGS, 'en'));
  readonly t = computed(() => DICTIONARIES[this.lang()]);

  constructor() {
    effect(() => this.document.documentElement.setAttribute('lang', this.lang()));
  }

  set(lang: Lang): void {
    this.lang.set(lang);
    writePreference(this.storage, LANG_STORAGE_KEY, lang);
  }
}
