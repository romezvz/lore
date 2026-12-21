import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../core/language.service';
import { Art } from '../ui/art';
import { Face } from '../ui/face';
import { Icon } from '../ui/icon';
import { Wordmark } from '../ui/wordmark';

/**
 * Home (Stitch home_*): wordmark, discreet Settings button (straight to the Settings screen, final
 * audit fix 1), the welcome line and the three experiences in the order Feel, Reflect, Play (Jose,
 * 2026-12-16; Stitch had Play second). Mobile: stacked cards. Tablet: Feel and Reflect side by
 * side, Play across. Desktop: three columns.
 */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink, Art, Face, Icon, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page gap-6 md:gap-8' },
  template: `
    @let t = i18n.t();
    <header class="flex items-center justify-between pt-1">
      <app-wordmark class="h-[19px] md:h-[22px]" />
      <a
        routerLink="/settings"
        [attr.aria-label]="t.common.settings"
        class="icon-btn -mr-3 hover:bg-surface-secondary"
      >
        <app-icon name="tune" class="size-5" />
      </a>
    </header>

    <section class="flex w-full flex-col lg:mt-auto gap-1 animate-surface-enter">
      <h1 class="font-display text-display-lg-mobile md:text-display-lg">{{ t.tagline }}</h1>
      <p class="text-body-md text-muted md:text-body-lg">{{ t.philosophy }}</p>
    </section>

    <nav
      [attr.aria-label]="t.titles.home"
      class="grid w-full flex-1 content-center lg:mt-[calc(clamp(32px,5.4dvh,56px)-32px)] lg:mb-auto lg:flex-none gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3"
    >
      <a
        routerLink="/feel"
        class="card card-tile group border border-border bg-surface hover:bg-surface-secondary"
        (pointerenter)="middle.react()"
      >
        <div class="flex flex-col gap-1">
          <span class="eyebrow text-muted">{{ t.names.feel }}</span>
          <h2 class="card-title">{{ t.home.feel }}</h2>
        </div>
        <div
          class="flex shrink-0 items-center -space-x-2 md:self-end"
          style="--cutout: var(--color-surface)"
        >
          <app-face emotion="happy" class="size-11 opacity-40 md:size-14" />
          <app-face #middle emotion="calm" class="relative z-10 size-16 md:size-20" />
          <app-face emotion="neutral" class="size-11 opacity-50 md:size-14" />
        </div>
      </a>

      <a
        routerLink="/reflect"
        class="card group min-h-[196px] flex-col bg-primary text-on-primary md:min-h-[290px] lg:min-h-[340px]"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="flex flex-col gap-1">
            <span class="eyebrow opacity-75">{{ t.names.reflect }}</span>
            <h2 class="font-display text-headline-lg">{{ t.home.reflect }}</h2>
          </div>
          <app-icon
            name="forward"
            class="size-5 opacity-80 transition-transform duration-state-change group-hover:translate-x-0.5 md:hidden"
          />
        </div>
        <app-art name="reflect" class="h-16 w-full md:h-24 md:w-52 md:self-end" />
      </a>

      <a
        routerLink="/play"
        class="card group min-h-[144px] items-center border border-transparent bg-surface-secondary hover:border-primary md:col-span-2 md:min-h-[230px] lg:col-span-1 lg:min-h-[340px] lg:flex-col lg:items-stretch"
      >
        <div class="flex flex-col gap-1">
          <span class="eyebrow text-muted">{{ t.names.play }}</span>
          <h2 class="card-title">{{ t.home.play }}</h2>
        </div>
        <app-art name="play" class="card-art size-24 text-primary md:size-32 lg:self-end" />
      </a>
    </nav>
  `,
  styles: `
    .card {
      @apply flex justify-between gap-4 rounded-xl p-6 transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background md:p-8;
    }
    .card-tile {
      @apply min-h-[144px] items-center md:min-h-[290px] md:flex-col md:items-stretch lg:min-h-[340px];
    }
    .card-title {
      @apply font-display text-headline-md md:text-headline-lg;
    }
    .card-art {
      @apply transition-transform duration-state-change group-hover:scale-[1.04];
    }
  `,
})
export class HomePage {
  protected readonly i18n = inject(LanguageService);
}
