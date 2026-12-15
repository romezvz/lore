import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

/**
 * Top bar of every inner screen, as in Stitch: a quiet back link on the left (always an explicit
 * destination, never browser history) and a label or a tool button on the right (projected).
 */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-11 items-center justify-between gap-4' },
  template: `
    <a
      [routerLink]="back()"
      class="focus-ring -ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-label-md text-muted transition-colors duration-state-change hover:text-on-surface"
    >
      <app-icon name="back" class="size-[18px]" />
      <span>{{ backLabel() }}</span>
    </a>
    <ng-content />
  `,
})
export class PageHeader {
  readonly back = input.required<string>();
  readonly backLabel = input.required<string>();
}
