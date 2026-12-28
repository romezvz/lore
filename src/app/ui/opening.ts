import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OpeningService } from '../core/opening.service';
import { Face } from './face';

/** Opening of the installed app: a calm face takes one breath and gives way to the nine. */
@Component({
  selector: 'app-opening',
  imports: [Face],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'bg-background',
    'aria-hidden': 'true',
    '[class.run]': 'opening.ready()',
    '(click)': 'opening.end()',
    '(document:keydown)': 'opening.end()',
    '(animationend)': 'finish($event)',
  },
  template: `<app-face emotion="calm" />`,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 60;
      display: grid;
      place-items: center;
      overflow: hidden;
    }
    :host(.run) {
      animation: leave 500ms 1500ms ease-out both;
    }
    @keyframes leave {
      to {
        opacity: 0;
      }
    }
    app-face {
      --cutout: var(--color-background);
      width: min(200px, 46vw, 46dvh);
      height: min(200px, 46vw, 46dvh);
      transform: scale(0.62);
      opacity: 0;
    }
    :host(.run) app-face {
      animation: breath 2000ms both;
    }
    @keyframes breath {
      from {
        transform: scale(0.62);
        opacity: 0;
        animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
      }
      22% {
        transform: scale(0.9);
        opacity: 1;
        animation-timing-function: ease-in-out;
      }
      70% {
        transform: scale(1.06);
        opacity: 1;
        animation-timing-function: ease-in;
      }
      to {
        transform: scale(0.8);
        opacity: 0;
      }
    }
  `,
})
export class Opening {
  protected readonly opening = inject(OpeningService);

  /** Only the cover's own fade ends it, not the pieces inside. */
  protected finish(event: AnimationEvent): void {
    if (event.target === event.currentTarget) this.opening.end();
  }
}
