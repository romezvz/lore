import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { LanguageService } from '../core/language.service';
import { HOME_PATH } from '../core/navigation';
import { Icon } from '../ui/icon';
import { Preferences } from '../ui/preferences';
import { Wordmark } from '../ui/wordmark';
import { FacePile } from './face-pile';

/**
 * Welcome page: one line, the nine faces piled up with a question from the app and, under them, the
 * way in. The wordmark sits exactly where Home's does. The link to the app is a full page load: the
 * landing runs without the router (see main.ts).
 *
 * The faces take whatever height the text leaves, in `svh` so nothing moves while a mobile browser
 * hides its toolbar. On phones held sideways, text and faces go side by side.
 */
@Component({
  selector: 'app-root',
  imports: [FacePile, Icon, Preferences, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'flex min-h-svh flex-col overflow-clip pt-[max(0.75rem,env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)]',
  },
  template: `
    @let t = i18n.t();
    @let l = t.landing;
    <header class="frame flex items-center justify-between pt-1">
      <app-wordmark class="h-[19px] md:h-[22px]" />
      <app-preferences />
    </header>

    <main
      class="flex flex-1 flex-col flat:grid flat:grid-cols-2 flat:grid-rows-[1fr_auto_auto_1fr] flat:gap-y-4"
    >
      <div
        class="frame flex flex-col items-center pt-[clamp(8px,3.4svh,44px)] text-center md:max-lg:pt-[7svh] flat:!row-start-2 flat:!items-start flat:!pr-4 flat:!pt-0 flat:!text-left"
      >
        <h1
          class="text-balance font-display text-[clamp(32px,10vw,40px)] font-semibold leading-[1.08] tracking-[-0.03em] [word-spacing:0.06em] md:text-[52px] lg:text-[clamp(52px,min(5.2vw,9svh),80px)] flat:!text-[30px]"
        >
          {{ t.tagline }}
        </h1>
        <p
          class="mt-3 text-balance text-body-lg text-muted lg:mt-[clamp(8px,1.8svh,16px)] lg:text-[20px] lg:leading-[30px] flat:!mt-2"
        >
          {{ l.description }}
        </p>
      </div>
      <app-face-pile
        class="mt-[clamp(12px,6svh-14px,52px)] min-h-[clamp(180px,38svh,420px)] flex-1 flat:!col-start-2 flat:!row-span-4 flat:!row-start-1 flat:!mt-0 flat:!min-h-0"
      />
      <div
        class="frame flex flex-col items-center pt-[clamp(12px,3svh,32px)] flat:!row-start-3 flat:!items-start flat:!pr-4 flat:!pt-0"
      >
        <a
          [href]="homePath"
          class="btn-primary min-h-[52px] w-full gap-2 text-[16px] md:w-auto md:px-10 lg:min-h-14"
        >
          {{ l.cta }}<app-icon name="forward" class="size-[18px]" />
        </a>
        <p class="mt-2.5 text-body-md text-muted">{{ l.free }}</p>
      </div>
    </main>

    <footer class="flex justify-center">
      <a href="https://romezvz.com" target="_blank" rel="noopener" class="btn-quiet px-3"
        >{{ l.signature }}<span class="sr-only"> {{ l.newTab }}</span></a
      >
    </footer>
  `,
  styles: `
    .frame {
      @apply mx-auto w-full max-w-[1216px];
      padding-left: max(clamp(1rem, 20vw - 3rem, 1.5rem), env(safe-area-inset-left));
      padding-right: max(clamp(1rem, 20vw - 3rem, 1.5rem), env(safe-area-inset-right));
    }
    @media (min-width: 768px) {
      .frame {
        padding-left: max(2rem, env(safe-area-inset-left));
        padding-right: max(2rem, env(safe-area-inset-right));
      }
    }
  `,
})
export class Landing {
  protected readonly i18n = inject(LanguageService);
  protected readonly homePath = HOME_PATH;

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(this.i18n.t().titles.home));
  }
}
