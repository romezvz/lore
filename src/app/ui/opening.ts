import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OpeningService } from '../core/opening.service';
import { LivingBreath } from '../landing/living-breath';

/** Opening of the installed app: one breath of the landing's circles, which opens into Home. */
@Component({
  selector: 'app-opening',
  imports: [LivingBreath],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'bg-background',
    'aria-hidden': 'true',
    '[class.run]': 'opening.ready()',
    '(click)': 'opening.end()',
    '(document:keydown)': 'opening.end()',
    '(animationend)': 'finish($event)',
  },
  template: `<app-living-breath inert /><span></span>`,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 60;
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
    :host {
      display: grid;
      place-items: center;
      --size: min(320px, 84vw, 84dvh);
    }
    app-living-breath,
    span {
      grid-area: 1 / 1;
    }
    /* The still centre is there from the first moment; the breath grows out of it. */
    span {
      width: calc(var(--size) * 0.028);
      aspect-ratio: 1;
      border-radius: 50%;
      background: rgb(var(--color-on-surface) / 0.6);
    }
    :host(.run) span {
      animation: leave 300ms 1300ms ease-out both;
    }
    app-living-breath {
      transform: scale(0.3);
      opacity: 0;
    }
    :host(.run) app-living-breath {
      animation:
        breathe-in 1300ms cubic-bezier(0.45, 0, 0.4, 1) forwards,
        breathe-out 700ms 1300ms ease-out forwards;
    }
    @keyframes breathe-in {
      from {
        transform: scale(0.3);
        opacity: 0;
      }
      60% {
        opacity: 1;
      }
      to {
        transform: scale(1.05);
        opacity: 1;
      }
    }
    @keyframes breathe-out {
      from {
        transform: scale(1.05);
        opacity: 1;
      }
      to {
        transform: scale(1.75);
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
