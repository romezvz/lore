import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../core/language.service';
import { HOME_PATH } from '../core/navigation';
import { Face } from '../ui/face';
import { Wordmark } from '../ui/wordmark';

/**
 * Unknown address: LORE's own 404, with a way home (as PROOF's 404 page). Workers answer every
 * path with the app, so this view asks search engines not to index it.
 */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, Face, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page gap-6' },
  template: `
    @let t = i18n.t();
    <header class="flex min-h-12 items-center pt-1">
      <a
        [routerLink]="homePath"
        [attr.aria-label]="t.common.home"
        class="focus-ring inline-flex min-h-11 items-center rounded-sm"
      >
        <app-wordmark class="h-[19px] md:h-[22px]" />
      </a>
    </header>
    <section
      class="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 text-center animate-surface-enter"
    >
      <app-face
        emotion="neutral"
        class="size-[clamp(48px,12svh,80px)]"
        style="--cutout: var(--color-background)"
      />
      <span class="eyebrow text-muted">404</span>
      <h1 class="font-display text-headline-lg">{{ t.notFound.title }}</h1>
      <p class="text-balance text-body-lg text-muted">{{ t.notFound.text }}</p>
      <a [routerLink]="homePath" class="btn-primary mt-2">{{ t.notFound.back }}</a>
    </section>
  `,
})
export class NotFoundPage {
  protected readonly i18n = inject(LanguageService);
  protected readonly homePath = HOME_PATH;

  constructor() {
    const meta = inject(Meta);
    meta.addTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));
  }
}
