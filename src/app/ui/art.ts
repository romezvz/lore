import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReflectCategory } from '../content/emotions';

export type ArtName = 'play' | 'reflect' | 'orbit' | 'flow' | 'balance' | ReflectCategory;

/**
 * Decorative LORE Shapes compositions from the Stitch export: the Home and Play cards and the five
 * Reflect categories. Monochrome, in currentColor; size from the host. Always aria-hidden.
 */
@Component({
  selector: 'app-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    @switch (name()) {
      @case ('play') {
        <svg viewBox="0 0 120 120" class="block h-full w-full overflow-visible">
          <ellipse
            cx="60"
            cy="60"
            rx="50"
            ry="20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.32"
            transform="rotate(-24 60 60)"
          />
          <ellipse
            cx="60"
            cy="60"
            rx="50"
            ry="20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.32"
            transform="rotate(24 60 60)"
          />
          <rect
            x="24"
            y="24"
            width="14"
            height="14"
            rx="5"
            fill="currentColor"
            opacity="0.24"
            transform="rotate(14 31 31)"
          />
          <circle cx="60" cy="60" r="12" fill="currentColor" />
          <g class="orbit-spin">
            <circle cx="98" cy="40" r="5.5" fill="currentColor" />
            <circle cx="24" cy="82" r="4" fill="currentColor" opacity="0.45" />
            <circle cx="78" cy="96" r="3" fill="currentColor" opacity="0.7" />
          </g>
        </svg>
      }
      @case ('reflect') {
        <!-- Phones: two shapes in the square the other cards use. From 768 px, the whole line. -->
        <svg viewBox="0 0 120 120" class="block h-full w-full overflow-visible md:hidden">
          <circle
            cx="40"
            cy="60"
            r="32"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            opacity="0.3"
          />
          <circle cx="40" cy="60" r="18" fill="currentColor" opacity="0.2" class="soft-pulse" />
          <circle cx="94" cy="60" r="22" fill="currentColor" opacity="0.9" class="soft-pulse" />
        </svg>
        <svg
          viewBox="0 0 300 76"
          class="hidden h-full w-full overflow-visible md:block"
          preserveAspectRatio="xMinYMid meet"
        >
          <circle
            cx="52"
            cy="38"
            r="32"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.24"
          />
          <circle cx="52" cy="38" r="18" fill="currentColor" opacity="0.16" class="soft-pulse" />
          <circle cx="150" cy="38" r="24" fill="currentColor" opacity="0.9" class="soft-pulse" />
          <path
            d="M196 38 Q224 14 252 38 T292 38"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            opacity="0.55"
            stroke-linecap="round"
          />
        </svg>
      }
      @case ('orbit') {
        <svg viewBox="0 0 120 120" class="block h-full w-full overflow-visible">
          <ellipse
            cx="60"
            cy="60"
            rx="50"
            ry="20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.35"
            transform="rotate(-24 60 60)"
          />
          <ellipse
            cx="60"
            cy="60"
            rx="50"
            ry="20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.35"
            transform="rotate(24 60 60)"
          />
          <circle cx="60" cy="60" r="11" fill="currentColor" />
          <g class="orbit-spin">
            <circle cx="98" cy="40" r="5.5" fill="currentColor" />
            <circle cx="24" cy="82" r="4" fill="currentColor" opacity="0.45" />
          </g>
        </svg>
      }
      @case ('flow') {
        <svg viewBox="0 0 120 120" class="block h-full w-full overflow-visible">
          <path
            d="M14 78 C36 28 64 28 80 58 C94 84 106 68 110 38"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
          />
          <path
            d="M14 92 C36 42 64 42 80 72"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.35"
            stroke-linecap="round"
          />
        </svg>
      }
      @case ('balance') {
        <svg viewBox="0 0 120 120" class="block h-full w-full overflow-visible">
          <circle cx="48" cy="56" r="24" fill="currentColor" opacity="0.18" />
          <circle cx="76" cy="64" r="22" fill="currentColor" opacity="0.88" />
          <rect x="44" y="24" width="28" height="16" rx="8" fill="currentColor" opacity="0.45" />
        </svg>
      }
      @case ('today') {
        <svg viewBox="0 0 260 150" class="block h-full w-full">
          <circle cx="95" cy="75" r="46" fill="currentColor" opacity="0.14" />
          <circle cx="155" cy="75" r="34" fill="currentColor" opacity="0.88" />
          <circle cx="204" cy="52" r="10" fill="currentColor" opacity="0.35" />
        </svg>
      }
      @case ('self') {
        <svg viewBox="0 0 260 150" class="block h-full w-full">
          <circle
            cx="130"
            cy="75"
            r="56"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.25"
          />
          <circle
            cx="130"
            cy="75"
            r="36"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            opacity="0.55"
          />
          <circle cx="130" cy="75" r="16" fill="currentColor" />
        </svg>
      }
      @case ('perspective') {
        <svg viewBox="0 0 260 150" class="block h-full w-full">
          <ellipse
            cx="130"
            cy="75"
            rx="88"
            ry="30"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.3"
            transform="rotate(-16 130 75)"
          />
          <ellipse
            cx="130"
            cy="75"
            rx="88"
            ry="30"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.3"
            transform="rotate(16 130 75)"
          />
          <circle cx="130" cy="75" r="18" fill="currentColor" />
        </svg>
      }
      @case ('gratitude') {
        <svg viewBox="0 0 260 150" class="block h-full w-full">
          <path
            d="M24 84 C68 42 108 108 152 68 C186 38 214 90 238 64"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
          />
          <path
            d="M24 102 C68 60 108 126 152 86"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            opacity="0.3"
            stroke-linecap="round"
          />
        </svg>
      }
      @case ('curiosity') {
        <svg viewBox="0 0 260 150" class="block h-full w-full">
          <rect x="76" y="42" width="44" height="66" rx="22" fill="currentColor" opacity="0.2" />
          <rect x="132" y="42" width="44" height="66" rx="22" fill="currentColor" />
          <circle cx="198" cy="54" r="9" fill="currentColor" opacity="0.4" />
        </svg>
      }
    }
  `,
})
export class Art {
  readonly name = input.required<ArtName>();
}
