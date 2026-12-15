import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName = 'back' | 'forward' | 'tune' | 'close' | 'expand' | 'check';

/**
 * The six interface icons, drawn as simple strokes in the spirit of the Material Symbols the
 * Stitch export loads from a CDN: inline, so the app makes no third-party requests. Size and
 * colour come from the host (`size-5`, `text-muted`…).
 */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 24 24"
      class="block h-full w-full"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      @switch (name()) {
        @case ('back') {
          <path d="M19 12H5M11 6l-6 6 6 6" />
        }
        @case ('forward') {
          <path d="M5 12h14M13 6l6 6-6 6" />
        }
        @case ('tune') {
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        }
        @case ('close') {
          <path d="M6 6l12 12M18 6L6 18" />
        }
        @case ('expand') {
          <path d="M7 10l5 5 5-5" />
        }
        @case ('check') {
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        }
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
}
