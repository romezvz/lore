import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LANG_OPTIONS } from '../content/ui';
import { LanguageService } from '../core/language.service';
import { ThemeService } from '../core/theme.service';
import { ChoiceMenu } from './choice-menu';
import { Icon } from './icon';

/** Language and theme, the only preferences: the same two controls on the landing and Home. */
@Component({
  selector: 'app-preferences',
  imports: [ChoiceMenu, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: '-mr-3 flex items-center' },
  template: `
    @let t = i18n.t();
    <button
      #langTrigger
      type="button"
      aria-haspopup="menu"
      [attr.aria-expanded]="langMenu.isOpen()"
      [attr.aria-label]="t.common.language + ': ' + i18n.lang().toUpperCase()"
      (click)="langMenu.open(langTrigger)"
      class="focus-ring inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-label-md font-semibold transition-colors duration-state-change hover:bg-surface-secondary"
    >
      <span>{{ i18n.lang().toUpperCase() }}</span>
      <app-icon name="expand" class="size-4 text-muted" />
    </button>
    <app-choice-menu
      #langMenu
      [label]="t.common.language"
      [options]="languages"
      [value]="i18n.lang()"
      (choose)="i18n.set($event)"
    />
    @let themeLabel = theme.dark() ? t.common.toLight : t.common.toDark;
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
  `,
})
export class Preferences {
  protected readonly i18n = inject(LanguageService);
  protected readonly theme = inject(ThemeService);
  protected readonly languages = LANG_OPTIONS;
}
