import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LANG_NAMES, LANG_OPTIONS } from '../content/ui';
import { LanguageService } from '../core/language.service';
import { MOTION_PREFERENCES, MotionPreference, MotionService } from '../core/motion.service';
import { HOME_PATH } from '../core/navigation';
import { THEME_PREFERENCES, ThemePreference, ThemeService } from '../core/theme.service';
import { APP_VERSION } from '../core/version';
import { ChoiceMenu } from '../ui/choice-menu';
import { Icon } from '../ui/icon';
import { PageHeader } from '../ui/page-header';
import { Wordmark } from '../ui/wordmark';

/**
 * Settings (Stitch settings_* and its three states): the final screen that replaces the old
 * Home dialog (final audit fix 1). Every change applies at once and is the only thing LORE
 * stores, on this device. Appearance and Motion are radio groups (arrow keys move the choice);
 * Language uses the same compact selector as Reflect.
 */
@Component({
  selector: 'app-settings-page',
  imports: [ChoiceMenu, Icon, PageHeader, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page gap-6' },
  template: `
    @let t = i18n.t();
    <app-page-header [back]="homePath" [backLabel]="t.common.home">
      <span class="eyebrow text-muted">{{ t.settings.title }}</span>
    </app-page-header>

    <div
      class="mx-auto flex w-full max-w-[540px] flex-1 animate-surface-enter flex-col gap-6 lg:justify-center"
    >
      <h1 class="sr-only">{{ t.settings.title }}</h1>

      <section class="flex flex-col gap-2" aria-labelledby="appearance-label">
        <h2 id="appearance-label" class="eyebrow">{{ t.settings.appearance }}</h2>
        <div
          class="grid grid-cols-3 gap-2 lg:gap-4"
          role="radiogroup"
          aria-labelledby="appearance-label"
          (keydown)="radioKeys($event, themes, theme.preference(), setTheme)"
        >
          @for (option of themes; track option) {
            @let checked = theme.preference() === option;
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="checked"
              [attr.tabindex]="checked ? 0 : -1"
              (click)="setTheme(option)"
              class="focus-ring flex flex-col items-center gap-1 rounded-xl bg-surface p-2 text-center transition-colors duration-state-change hover:bg-surface-secondary lg:gap-2 lg:p-4"
              [class]="checked ? 'border-2 border-primary' : 'border border-border'"
            >
              <span
                class="flex h-11 w-full overflow-hidden rounded-md border lg:h-12"
                [class]="option === 'dark' ? 'border-[#303030]' : 'border-[#E5E5E2]'"
                aria-hidden="true"
              >
                @if (option !== 'dark') {
                  <span class="preview bg-[#F9F6F0]" [class.w-1/2]="option === 'system'">
                    <span class="h-1.5 w-8 max-w-full rounded-full bg-[#171717]"></span>
                    <span class="h-1 w-5 max-w-full rounded-full bg-[#E5E5E2]"></span>
                  </span>
                }
                @if (option !== 'light') {
                  <span class="preview bg-[#161412]" [class.w-1/2]="option === 'system'">
                    <span class="h-1.5 w-8 max-w-full rounded-full bg-[#F5F5F2]"></span>
                    <span class="h-1 w-5 max-w-full rounded-full bg-[#303030]"></span>
                  </span>
                }
              </span>
              <span class="text-label-md" [class.font-semibold]="checked">{{
                t.settings[option]
              }}</span>
            </button>
          }
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="eyebrow">{{ t.settings.language }}</h2>
        <button
          #langTrigger
          type="button"
          aria-haspopup="menu"
          [attr.aria-expanded]="langMenu.isOpen()"
          (click)="langMenu.open(langTrigger)"
          class="focus-ring flex min-h-[52px] w-full items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-2 transition-colors duration-state-change hover:bg-surface-secondary lg:px-6"
        >
          <span class="text-body-md">{{ t.settings.appLanguage }}</span>
          <span class="inline-flex items-center gap-1 text-label-md text-muted">
            <span>{{ langNames[i18n.lang()] }}</span>
            <app-icon name="expand" class="size-[18px]" />
          </span>
        </button>
        <app-choice-menu
          #langMenu
          align="end"
          [label]="t.settings.language"
          [options]="languages"
          [value]="i18n.lang()"
          (choose)="i18n.set($event)"
        />
      </section>

      <section class="flex flex-col gap-2" aria-labelledby="motion-label">
        <h2 id="motion-label" class="eyebrow">{{ t.settings.motion }}</h2>
        <div
          class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface"
          role="radiogroup"
          aria-labelledby="motion-label"
          (keydown)="radioKeys($event, motions, motion.preference(), setMotion)"
        >
          @for (option of motions; track option) {
            @let checked = motion.preference() === option;
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="checked"
              [attr.tabindex]="checked ? 0 : -1"
              (click)="setMotion(option)"
              class="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors duration-state-change hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            >
              <span class="flex flex-col gap-1">
                <span class="text-label-lg">{{
                  option === 'system' ? t.settings.system : t.settings.reduced
                }}</span>
                <span class="text-label-md text-muted">{{
                  option === 'system' ? t.settings.motionSystemDesc : t.settings.motionReducedDesc
                }}</span>
              </span>
              <app-icon name="check" class="size-5 text-primary" [class.opacity-0]="!checked" />
            </button>
          }
        </div>
      </section>

      <section class="flex flex-col gap-2 border-t border-border pt-4">
        <h2 class="sr-only">{{ t.settings.about }}</h2>
        <div class="flex items-center justify-between">
          <app-wordmark class="h-4" />
          <span
            class="text-label-sm tabular-nums"
            [attr.aria-label]="t.settings.version + ' ' + version"
            >v{{ version }}</span
          >
        </div>
        <div class="flex flex-col gap-1">
          <p class="font-display text-label-lg">{{ t.tagline }} {{ t.philosophy }}</p>
          <p class="text-body-md">{{ t.settings.privacy }}</p>
          <p class="text-label-md text-on-surface/80">{{ t.settings.localNote }}</p>
          <a
            href="/licenses.txt"
            class="focus-ring mt-1 self-start rounded-sm text-label-md text-muted underline decoration-border underline-offset-4 transition-colors hover:text-on-surface"
            >{{ t.settings.licenses }}</a
          >
        </div>
      </section>
    </div>
  `,
  styles: `
    .preview {
      @apply flex h-full w-full flex-col justify-center gap-1 p-2;
    }
  `,
})
export class SettingsPage {
  protected readonly i18n = inject(LanguageService);
  protected readonly homePath = HOME_PATH;
  protected readonly theme = inject(ThemeService);
  protected readonly motion = inject(MotionService);

  protected readonly version = APP_VERSION;
  protected readonly themes = THEME_PREFERENCES;
  protected readonly motions = MOTION_PREFERENCES;
  protected readonly langNames = LANG_NAMES;
  protected readonly languages = LANG_OPTIONS;

  protected readonly setTheme = (value: ThemePreference) => this.theme.set(value);
  protected readonly setMotion = (value: MotionPreference) => this.motion.set(value);

  /** Radio group keys: arrows move the choice (and focus) with wrap-around, as native radios do. */
  protected radioKeys<T extends string>(
    event: KeyboardEvent,
    values: readonly T[],
    current: T,
    set: (value: T) => void,
  ): void {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    if (!forward && !backward) return;
    event.preventDefault();
    const index = values.indexOf(current);
    const next = values[(index + (forward ? 1 : -1) + values.length) % values.length];
    set(next);
    const group = event.currentTarget as HTMLElement;
    queueMicrotask(() =>
      group.querySelectorAll<HTMLElement>('[role="radio"]')[values.indexOf(next)]?.focus(),
    );
  }
}
