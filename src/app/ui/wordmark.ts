import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The `lore.` wordmark from the Stitch brand assets (lore_wordmark_*.svg), cropped to the glyphs
 * and drawn in currentColor so one element serves both themes. Height comes from the host.
 */
@Component({
  selector: 'app-wordmark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block text-on-surface' },
  template: `
    <svg viewBox="56 14 392 150" class="block h-full w-auto" role="img" aria-label="lore.">
      <g fill="currentColor" transform="translate(56.9577 162.6222) scale(0.0990753 -0.0990753)">
        <path d="M486 1490H86V0H486Z" />
        <path
          transform="translate(517 0)"
          d="M622 -24C966 -24 1198 190 1198 528C1198 865 966 1080 622 1080C279 1080 46 865 46 528C46 189 279 -24 622 -24ZM622 288C527 288 450 369 450 528C450 687 527 768 622 768C717 768 794 687 794 528C794 369 717 288 622 288Z"
        />
        <path
          transform="translate(1706 0)"
          d="M86 0H486V506C486 647 565 736 690 736H836V1056H736C591 1056 514 1006 476 864H474V1056H86Z"
        />
        <path
          transform="translate(2503 0)"
          d="M607 -24C885 -24 1109 129 1148 345H794C772 288 708 254 623 254C507 254 437 320 434 432H1152V539C1152 856 923 1080 599 1080C275 1080 46 851 46 528C46 205 278 -24 607 -24ZM437 656C451 743 513 794 610 794C707 794 769 743 783 656Z"
        />
        <rect x="3677" y="0" width="255" height="255" />
      </g>
    </svg>
  `,
})
export class Wordmark {}
