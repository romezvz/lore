import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { LANG_OPTIONS } from '../content/ui';
import { LanguageService } from '../core/language.service';
import { HOME_PATH } from '../core/navigation';
import { ThemeService } from '../core/theme.service';
import { ChoiceMenu } from '../ui/choice-menu';
import { Icon } from '../ui/icon';
import { Wordmark } from '../ui/wordmark';
import { LivingBreath } from './living-breath';

/**
 * Welcome page: the Living Breath, one line and the way in. The wordmark sits exactly where Home's
 * does. The link to the app is a full page load: the landing runs without the router (see main.ts).
 *
 * `--size`, the breath's diameter, is what the screen has left once everything else is placed, in
 * `svh` so it does not change while a mobile browser hides its toolbar.
 */
@Component({
  selector: 'app-root',
  imports: [ChoiceMenu, Icon, LivingBreath, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'page min-h-svh [--size:clamp(168px,min(84vw,100svh-436px),460px)] lg:[--size:clamp(280px,min(45vw,100svh-176px),580px)]',
  },
  template: `
    @let t = i18n.t();
    @let l = t.landing;
    <header class="flex items-center justify-between pt-1">
      <app-wordmark class="h-[19px] md:h-[22px]" />
      <div class="-mr-3 flex items-center">
        <a
          href="https://romezvz.com"
          class="btn-quiet hidden px-4 font-mono text-mono-md lg:inline-flex"
          >{{ l.signature }}</a
        >
        <span class="mx-2 hidden h-4 w-px bg-border lg:block" aria-hidden="true"></span>
        <button
          #langTrigger
          type="button"
          aria-haspopup="menu"
          [attr.aria-expanded]="langMenu.isOpen()"
          [attr.aria-label]="t.settings.language + ': ' + i18n.lang().toUpperCase()"
          (click)="langMenu.open(langTrigger)"
          class="focus-ring inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-label-md transition-colors duration-state-change hover:bg-surface-secondary"
        >
          <span>{{ i18n.lang().toUpperCase() }}</span>
          <app-icon name="expand" class="size-[18px]" />
        </button>
        <app-choice-menu
          #langMenu
          align="end"
          [label]="t.settings.language"
          [options]="languages"
          [value]="i18n.lang()"
          (choose)="i18n.set($event)"
        />
        @let themeLabel = theme.dark() ? l.toLight : l.toDark;
        <button
          type="button"
          (click)="theme.toggle()"
          [attr.aria-label]="themeLabel"
          [title]="themeLabel"
          class="icon-btn hover:bg-surface-secondary"
          data-theme-toggle
        >
          <app-icon [name]="theme.dark() ? 'sun' : 'moon'" class="size-5" />
        </button>
      </div>
    </header>

    <main
      class="flex flex-1 flex-col items-center justify-center gap-[clamp(12px,3svh,28px)] py-3 text-center lg:flex-row lg:justify-between lg:gap-12 lg:text-left"
    >
      <app-living-breath class="lg:order-last" />
      <div class="flex w-full max-w-[460px] flex-col items-center lg:items-start">
        <h1
          class="font-display text-[clamp(28px,8.7vw,34px)] font-semibold leading-[1.15] tracking-[-0.02em] md:text-[40px] lg:text-[clamp(44px,3.9vw,56px)]"
        >
          {{ t.tagline }}
        </h1>
        <p class="mt-3 whitespace-pre-line text-balance text-body-lg text-muted lg:mt-5">
          {{ l.description }}
        </p>
        <a
          [href]="homePath"
          class="btn-primary mt-[clamp(20px,3.3svh,28px)] min-h-[52px] w-full gap-2 md:w-auto lg:mt-10 lg:min-h-14 lg:px-10 lg:text-[16px]"
        >
          {{ l.cta }}<app-icon name="forward" class="size-[18px]" />
        </a>
        <p class="mt-3 text-body-md text-muted lg:mt-4">{{ l.free }}</p>
      </div>
    </main>

    <footer class="flex justify-center lg:hidden">
      <a href="https://romezvz.com" class="btn-quiet font-mono text-mono-md">{{ l.signature }}</a>
    </footer>
  `,
})
export class Landing {
  protected readonly i18n = inject(LanguageService);
  protected readonly theme = inject(ThemeService);
  protected readonly homePath = HOME_PATH;
  protected readonly languages = LANG_OPTIONS;

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(this.i18n.t().titles.home));
  }
}
