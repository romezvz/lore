import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../core/language.service';
import { HOME_PATH } from '../core/navigation';
import { Art } from '../ui/art';
import { PageHeader } from '../ui/page-header';
import { SiteFooter } from '../ui/site-footer';

/**
 * Play selection (Stitch play_selection_*): the only way into Orbit, Flow and Balance, as approved
 * in the final design audit (no extra navigation between experiences). No goals, no timers.
 */
@Component({
  selector: 'app-play-page',
  imports: [RouterLink, Art, PageHeader, SiteFooter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page gap-6 md:gap-8' },
  template: `
    @let t = i18n.t();
    <app-page-header [back]="homePath" [backLabel]="t.common.home">
      <span class="eyebrow text-muted">{{ t.names.play }}</span>
    </app-page-header>

    <section class="flex w-full mt-auto animate-surface-enter flex-col gap-1">
      <h1 class="font-display text-display-lg-mobile md:text-display-lg">{{ t.play.title }}</h1>
      <p class="text-body-md text-muted md:text-body-lg">{{ t.play.subtitle }}</p>
    </section>

    <ul
      class="grid w-full lg:mt-[calc(clamp(32px,5.4dvh,56px)-32px)] mb-auto gap-3 md:gap-6 lg:grid-cols-3"
    >
      @for (item of items; track item.id) {
        <li>
          <a
            [routerLink]="'/play/' + item.id"
            class="group flex min-h-[clamp(128px,17dvh,144px)] items-center justify-between gap-4 rounded-xl border px-6 py-4 transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background md:min-h-[200px] md:p-8 lg:h-full lg:min-h-[320px] lg:flex-col lg:items-stretch"
            [class]="
              item.tonal
                ? 'border-transparent bg-surface-secondary hover:border-primary'
                : 'border-border bg-surface hover:bg-surface-secondary'
            "
          >
            <div class="flex flex-col gap-1">
              <h2 class="font-display text-headline-md md:text-headline-lg">
                {{ t.names[item.id] }}
              </h2>
              <p class="text-body-md text-muted">{{ t.play[item.id].card }}</p>
            </div>
            <app-art
              [name]="item.id"
              class="size-24 shrink-0 text-primary transition-transform duration-state-change group-hover:scale-[1.04] md:size-32 lg:self-end"
            />
          </a>
        </li>
      }
    </ul>

    <app-site-footer />
  `,
})
export class PlayPage {
  protected readonly i18n = inject(LanguageService);
  protected readonly homePath = HOME_PATH;
  protected readonly items = [
    { id: 'orbit', tonal: false },
    { id: 'flow', tonal: true },
    { id: 'balance', tonal: false },
  ] as const;
}
