import { DestroyRef, Signal, inject, signal } from '@angular/core';

/** A signal that follows a media query. Create it in an injection context. */
export function mediaQuery(view: Window | null, query: string): Signal<boolean> {
  const media = view?.matchMedia?.(query);
  const matches = signal(media?.matches ?? false);
  const onChange = (event: MediaQueryListEvent) => matches.set(event.matches);
  media?.addEventListener('change', onChange);
  inject(DestroyRef).onDestroy(() => media?.removeEventListener('change', onChange));
  return matches.asReadonly();
}
