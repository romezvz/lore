import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LanguageService } from './core/language.service';
import { MotionService } from './core/motion.service';
import { ThemeService } from './core/theme.service';

/**
 * Application shell: no global navigation (each screen has its own quiet header, as in Stitch),
 * a skip link, and the preference services started once so theme, language and motion apply on
 * every route.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      (click)="main.focus()"
      class="focus-ring sr-only rounded-full bg-primary text-label-md text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:px-4 focus:py-2"
    >
      {{ i18n.t().common.skip }}
    </button>
    <main #main id="main" tabindex="-1" class="outline-none">
      <router-outlet />
    </main>
  `,
})
export class App {
  protected readonly i18n = inject(LanguageService);

  constructor() {
    inject(ThemeService);
    inject(MotionService);
  }
}
