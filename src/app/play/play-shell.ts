import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PageHeader } from '../ui/page-header';

/**
 * Frame shared by Orbit, Flow and Balance (Stitch play_orbit/flow/balance_*): back to Play and one
 * tool button (Reset or Clear) in the header, the stage, then the name and a one-line hint.
 * Leaving is always one tap, with no confirmation.
 */
@Component({
  selector: 'app-play-shell',
  imports: [PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page' },
  template: `
    <app-page-header back="/play" [backLabel]="backLabel()">
      <ng-content select="[tool]" />
    </app-page-header>
    <section
      class="flex flex-1 animate-surface-enter flex-col items-center justify-center gap-4 py-2 lg:gap-6 lg:py-4"
    >
      <ng-content />
      <div class="flex max-w-[480px] flex-col gap-1 text-center">
        <h1 class="font-display text-headline-md">{{ title() }}</h1>
        <p class="text-body-md text-muted">{{ hint() }}</p>
      </div>
    </section>
  `,
})
export class PlayShell {
  readonly title = input.required<string>();
  readonly hint = input.required<string>();
  readonly backLabel = input.required<string>();
}
