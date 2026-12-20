import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  'back' | 'forward' | 'tune' | 'close' | 'expand' | 'check' | 'sun' | 'moon' | 'pause' | 'play';

/**
 * The interface icons, drawn as simple strokes in the spirit of the Material Symbols the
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
        @case ('sun') {
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"
          />
        }
        @case ('moon') {
          <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z" />
        }
        @case ('pause') {
          <path d="M9 6.5v11M15 6.5v11" />
        }
        @case ('play') {
          <path d="M8.5 6v12l9.5-6z" />
        }
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
}
