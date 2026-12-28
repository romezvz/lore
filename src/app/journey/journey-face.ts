import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Emotion } from '../content/emotions';
import { animationLoop } from '../core/animation-loop';
import { MotionService } from '../core/motion.service';
import { DRAWINGS, Shape, mixShapes, shapeOf, toPath } from './face-shapes';

const MORPH_S = 0.85;
/** How long it keeps looking at the pointer after it stops. */
const LOOK_MS = 2400;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The face that goes with the person through the journey: it changes from one emotion to another,
 * blinks, breathes and looks at the pointer. Only changing takes a frame loop; the rest is CSS.
 * Decorative: the words next to it say the same.
 */
@Component({
  selector: 'app-journey-face',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block text-primary',
    'aria-hidden': 'true',
    '(document:pointermove)': 'look($event)',
    '(document:pointerdown)': 'look($event)',
  },
  template: `
    <svg #svg viewBox="0 0 96 96" class="face block h-full w-full overflow-visible">
      <g class="breath">
        <circle #ghost cx="38" cy="40" r="28" fill="currentColor" opacity="0" />
        <circle #ghost2 cx="58" cy="38" r="26" fill="currentColor" opacity="0" />
        <path #body fill="currentColor" stroke="currentColor" stroke-linejoin="round" />
        <g [class.face-eyes]="open()">
          <path #left class="cut-s" />
          <path #right class="cut-s" />
        </g>
        <path #mouth class="cut-s" />
      </g>
    </svg>
  `,
  styles: `
    :host {
      --cutout: var(--color-background);
    }
    .breath {
      transform-box: fill-box;
      transform-origin: 50% 90%;
      animation: breath 5.5s ease-in-out infinite;
    }
    .cut-s {
      transition: translate 320ms ease-out;
    }
    @keyframes breath {
      50% {
        transform: scale(1.025, 1.035);
      }
    }
  `,
})
export class JourneyFace {
  private readonly motion = inject(MotionService);
  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly ghost = viewChild.required<ElementRef<SVGElement>>('ghost');
  private readonly ghost2 = viewChild.required<ElementRef<SVGElement>>('ghost2');
  private readonly body = viewChild.required<ElementRef<SVGElement>>('body');
  private readonly left = viewChild.required<ElementRef<SVGElement>>('left');
  private readonly right = viewChild.required<ElementRef<SVGElement>>('right');
  private readonly mouth = viewChild.required<ElementRef<SVGElement>>('mouth');

  /** Only open, round eyes blink. */
  protected readonly open = signal(false);

  private emotion: Emotion | null = null;
  private shape: Shape | null = null;
  private from: Shape | null = null;
  private to: Shape | null = null;
  private progress = 1;
  private lookTimer = 0;

  private readonly loop = animationLoop((dt) => {
    if (this.progress >= 1 || !this.from || !this.to) return false;
    this.progress = Math.min(1, this.progress + dt / MORPH_S);
    this.draw(mixShapes(this.from, this.to, ease(this.progress)));
    return this.progress < 1;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.lookTimer));
  }

  /** What is on screen now, for the image. */
  current(): Shape | null {
    return this.shape;
  }

  /** Changes to that face; at once when there was none, or with reduced motion. */
  show(emotion: Emotion, atOnce = false): void {
    if (emotion === this.emotion && this.progress >= 1) return;
    const shape = shapeOf(emotion);
    if (!shape) return;
    this.settle(emotion);
    if (!this.shape || atOnce || this.motion.reduced()) {
      this.progress = 1;
      this.draw(shape);
      return;
    }
    this.from = this.shape;
    this.to = shape;
    this.progress = 0;
    this.loop.wake();
  }

  /** Stays somewhere between two faces. */
  blend(a: Emotion, b: Emotion, t: number): void {
    const from = shapeOf(a);
    const to = shapeOf(b);
    if (!from || !to) return;
    this.settle(t < 0.5 ? a : b);
    // In between it is neither: whichever face comes next has to be drawn again.
    this.emotion = t <= 0 ? a : t >= 1 ? b : null;
    this.progress = 1;
    this.draw(mixShapes(from, to, t));
  }

  hop(): void {
    const element = this.svg().nativeElement;
    if (this.motion.reduced() || typeof element.animate !== 'function') return;
    element.animate(
      [
        { transform: 'none' },
        { transform: 'translateY(3%) scale(1.05, 0.93)', offset: 0.2 },
        { transform: 'translateY(-9%) scale(0.97, 1.04)', offset: 0.5 },
        { transform: 'none' },
      ],
      { duration: 640, easing: 'cubic-bezier(0.37, 0, 0.63, 1)' },
    );
  }

  protected look(event: PointerEvent): void {
    if (this.motion.reduced() || !this.shape) return;
    const element = this.svg().nativeElement;
    const box = element.getBoundingClientRect();
    if (!box.width) return;
    const dx = event.clientX - box.left - box.width / 2;
    const dy = event.clientY - box.top - box.height / 2;
    const distance = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, distance / (box.width * 0.7));
    element.style.setProperty(
      '--look',
      `${((dx / distance) * 4.5 * reach).toFixed(1)}px ${((dy / distance) * 3.5 * reach).toFixed(1)}px`,
    );
    clearTimeout(this.lookTimer);
    this.lookTimer = window.setTimeout(() => element.style.removeProperty('--look'), LOOK_MS);
  }

  private settle(emotion: Emotion): void {
    this.emotion = emotion;
    this.open.set(DRAWINGS[emotion].left.endsWith('h.01'));
  }

  private draw(shape: Shape): void {
    this.shape = shape;
    const set = (ref: ElementRef<SVGElement>, d: string, width: number) => {
      ref.nativeElement.setAttribute('d', d);
      ref.nativeElement.setAttribute('stroke-width', width.toFixed(2));
    };
    set(this.body(), toPath(shape.body, true), shape.outline);
    set(this.left(), toPath(shape.left), shape.eyes);
    set(this.right(), toPath(shape.right), shape.eyes);
    set(this.mouth(), toPath(shape.mouth), shape.lips);
    const pale = (shape.ghosts * 0.25).toFixed(3);
    this.ghost().nativeElement.setAttribute('opacity', pale);
    this.ghost2().nativeElement.setAttribute('opacity', pale);
  }
}
