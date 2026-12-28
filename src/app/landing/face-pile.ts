import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { EMOTIONS, Emotion } from '../content/emotions';
import { FEEL_QUESTIONS } from '../content/feel-questions';
import { LANGS } from '../content/ui';
import { animationLoop } from '../core/animation-loop';
import { Deck } from '../core/deck';
import { LanguageService } from '../core/language.service';
import { MotionService } from '../core/motion.service';
import { Face } from '../ui/face';
import { Body, Pile } from './pile-model';

/** Questions short enough, in every language, for the space kept for them above the faces. */
export const SHORT_QUESTIONS = Object.fromEntries(
  EMOTIONS.map((emotion) => [
    emotion,
    FEEL_QUESTIONS.en[emotion]
      .map((_, i) => i)
      .filter((i) => LANGS.every((lang) => FEEL_QUESTIONS[lang][emotion][i].length <= 48)),
  ]),
) as Record<Emotion, number[]>;

/** Who speaks by itself, before anyone touches the faces. */
const ROUND: readonly Emotion[] = [
  'tired',
  'happy',
  'overwhelmed',
  'calm',
  'angry',
  'sad',
  'neutral',
  'stressed',
  'anxious',
];
const FIRST_MS = 1900;
const TURN_MS = 6000;
/** How long the others look at whoever has just spoken. */
const LOOK_MS = 2200;

interface Hold {
  body: Body;
  dx: number;
  dy: number;
  x: number;
  y: number;
  travel: number;
}

/**
 * The nine faces, piled up. They fall in, then take turns: one darkens, hops and asks its question
 * while the rest look at it. Choosing a face does the same, and they can be dragged and thrown.
 *
 * The turns go round once and stop for good at the first touch or focus (WCAG 2.2.2). Everything
 * sleeps while nothing moves. With reduced motion they are already in place and only answer.
 * Nothing chosen here is kept or sent, as in Feel.
 */
@Component({
  selector: 'app-face-pile',
  imports: [Face],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col' },
  template: `
    @let t = i18n.t();
    <div
      class="pointer-events-none flex min-h-[52px] items-end justify-center px-4 text-center font-display text-[clamp(18px,5.13vw,20px)] font-semibold leading-[26px] tracking-[-0.015em] md:min-h-[64px] md:text-[24px] md:leading-8 lg:min-h-9 lg:text-[28px] lg:leading-9 flat:!min-h-[52px] flat:!text-[18px] flat:!leading-[26px]"
      [attr.aria-live]="touched() ? 'polite' : 'off'"
      aria-atomic="true"
    >
      @for (item of [spoken()]; track item?.id) {
        @if (item) {
          <p class="animate-surface-enter text-balance">
            <span class="text-muted">{{ t.feel.emotions[item.emotion] }}.</span>
            {{ question() }}
          </p>
        }
      }
    </div>
    <div
      #stage
      class="relative min-h-0 flex-1"
      [class.falling]="falling()"
      role="group"
      [attr.aria-label]="t.feel.title"
      (focusin)="touched.set(true)"
    >
      @for (emotion of emotions; track emotion; let i = $index) {
        <button
          #face
          type="button"
          class="face-button focus-ring"
          [attr.data-emotion]="emotion"
          [attr.aria-label]="t.feel.emotions[emotion]"
          [attr.aria-pressed]="spoken()?.emotion === emotion"
          [style.width.px]="size()"
          [style.height.px]="size()"
          (pointerdown)="grab($event, i)"
          (pointermove)="drag($event)"
          (pointerup)="release($event)"
          (pointercancel)="release($event)"
          (click)="choose(i)"
        >
          <app-face
            [emotion]="emotion"
            class="still h-full w-full"
            [style.--tone]="'var(--tone-' + (i % 3) + ')'"
          />
        </button>
      }
    </div>
  `,
  styles: `
    /* Three warm tones, so faces that touch stay apart, with dark features that are easy to read.
       The one speaking takes the ink, with its eyes and mouth cut out as in the app. */
    :host {
      --tone-0: #d2c8b8;
      --tone-1: #c5baa8;
      --tone-2: #dbd2c4;
      --features: 58 46 32;
    }
    :host-context(.dark) {
      --tone-0: #4a433a;
      --tone-1: #574f45;
      --tone-2: #40392f;
      --features: 235 226 212;
    }
    app-face {
      color: var(--tone);
      --cutout: var(--features);
      transition: color 280ms;
    }
    .face-button[aria-pressed='true'] app-face {
      color: rgb(var(--color-primary));
      --cutout: var(--color-background);
    }
    /* While they fall, they come out from under the text instead of crossing it. */
    .falling {
      clip-path: inset(0);
      -webkit-mask: linear-gradient(transparent, #000 64px);
      mask: linear-gradient(transparent, #000 64px);
    }
    .face-button {
      position: absolute;
      left: 0;
      top: 0;
      cursor: grab;
      /* Only the drawn shape answers (styles.css): the square around it may reach the link below. */
      pointer-events: none;
      border-radius: 30%;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      visibility: hidden;
      will-change: transform;
    }
    .face-button:active {
      cursor: grabbing;
    }
  `,
})
export class FacePile {
  protected readonly i18n = inject(LanguageService);
  private readonly motion = inject(MotionService);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly faces = viewChildren<ElementRef<HTMLElement>>('face');

  protected readonly emotions = EMOTIONS;
  protected readonly size = signal(96);
  protected readonly falling = signal(true);
  protected readonly touched = signal(false);
  protected readonly spoken = signal<{ id: number; emotion: Emotion; index: number } | null>(null);
  /** By index, so the question changes language in place. */
  protected readonly question = computed(() => {
    const item = this.spoken();
    return item && FEEL_QUESTIONS[this.i18n.lang()][item.emotion][item.index];
  });

  private pile?: Pile;
  private readonly decks = new Map<Emotion, Deck>();
  private readonly holds = new Map<number, Hold>();
  private dragged = false;
  private turn = 0;
  private timer = 0;
  /** What the faces look at, in stage pixels, and until when. */
  private gaze: { x: number; y: number; body?: Body; until: number } | null = null;
  private readonly eyes = EMOTIONS.map(() => ({ x: 0, y: 0 }));
  private readonly loop = animationLoop((dt) => this.frame(dt));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.stage().nativeElement;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(element);
      const look = (event: PointerEvent) => {
        if (event.pointerType === 'mouse' || this.holds.size) this.lookAt(this.point(event));
      };
      window.addEventListener('pointermove', look, { passive: true });
      this.schedule(this.motion.reduced() ? 0 : FIRST_MS);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        window.removeEventListener('pointermove', look);
        clearTimeout(this.timer);
      });
    });
  }

  protected choose(index: number): void {
    // The click that ends a drag is not a choice.
    if (this.dragged) return void (this.dragged = false);
    this.touched.set(true);
    this.speak(EMOTIONS[index]);
  }

  protected grab(event: PointerEvent, index: number): void {
    if (!this.pile || (event.pointerType === 'mouse' && event.button !== 0)) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.touched.set(true);
    this.falling.set(false);
    this.dragged = false;
    const { x, y } = this.point(event);
    const body = this.pile.bodies[index];
    this.holds.set(event.pointerId, {
      body,
      dx: x - body.x,
      dy: y - body.y,
      x,
      y,
      travel: 0,
    });
  }

  protected drag(event: PointerEvent): void {
    const hold = this.holds.get(event.pointerId);
    if (!hold) return;
    const { x, y } = this.point(event);
    hold.travel += Math.hypot(x - hold.x, y - hold.y);
    Object.assign(hold, { x, y });
    if (hold.travel < 8) return;
    this.dragged = true;
    hold.body.target = { x: x - hold.dx, y: y - hold.dy };
    this.pile?.wake();
    this.loop.wake();
  }

  protected release(event: PointerEvent): void {
    const hold = this.holds.get(event.pointerId);
    if (!hold) return;
    hold.body.target = null;
    this.holds.delete(event.pointerId);
    // After the click that follows, if there is one.
    setTimeout(() => (this.dragged = false));
    this.pile?.wake();
    this.loop.wake();
  }

  private speak(emotion: Emotion): void {
    const list = SHORT_QUESTIONS[emotion];
    let deck = this.decks.get(emotion);
    if (!deck) this.decks.set(emotion, (deck = new Deck(list.length)));
    this.spoken.update((last) => ({ id: (last?.id ?? 0) + 1, emotion, index: list[deck.next()] }));
    this.falling.set(false);
    const body = this.pile?.bodies.find((b) => b.emotion === emotion);
    if (!body || this.motion.reduced()) return;
    this.pile!.hop(body);
    this.lookAt({ x: body.x, y: body.y }, body);
  }

  private schedule(delay: number): void {
    this.timer = window.setTimeout(() => {
      if (this.touched()) return;
      if (!document.hidden) this.speak(ROUND[this.turn++]);
      if (this.turn < ROUND.length && !this.motion.reduced()) this.schedule(TURN_MS);
    }, delay);
  }

  private lookAt(point: { x: number; y: number }, body?: Body): void {
    if (this.motion.reduced()) return;
    this.gaze = { ...point, body, until: performance.now() + LOOK_MS };
    this.loop.wake();
  }

  private measure(): void {
    const element = this.stage().nativeElement;
    const { clientWidth: width, clientHeight: height } = element;
    if (!width || !height) return;
    const ceiling = element.getBoundingClientRect().top + window.scrollY;
    if (this.pile) this.pile.resize(width, height, ceiling);
    else this.pile = new Pile(width, height, ceiling);
    this.size.set(this.pile.size);
    if (this.motion.reduced()) {
      this.pile.settle();
      this.falling.set(false);
    }
    this.draw();
    this.loop.wake();
  }

  private frame(dt: number): boolean {
    const pile = this.pile;
    if (!pile) return false;
    if (!pile.asleep) pile.step(dt);
    const looking = this.look(dt);
    this.draw();
    return !pile.asleep || looking;
  }

  /** Eases every face's eyes towards what they look at. Returns whether they still have to move. */
  private look(dt: number): boolean {
    const { bodies, size } = this.pile!;
    if (this.gaze && performance.now() > this.gaze.until) this.gaze = null;
    const gaze = this.gaze;
    const ease = 1 - Math.exp(-dt * 7);
    let moving = !!gaze;
    bodies.forEach((body, i) => {
      let x = 0;
      let y = 0;
      if (gaze && gaze.body !== body) {
        const dx = (gaze.body?.x ?? gaze.x) - body.x;
        const dy = (gaze.body?.y ?? gaze.y) - body.y;
        const distance = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, distance / (size * 0.7)) / distance;
        // In the face's own axes, which may be tilted.
        const cos = Math.cos(body.angle);
        const sin = Math.sin(body.angle);
        x = (dx * cos + dy * sin) * reach * 4.5;
        y = (dy * cos - dx * sin) * reach * 3.5;
      }
      const eye = this.eyes[i];
      eye.x += (x - eye.x) * ease;
      eye.y += (y - eye.y) * ease;
      if (Math.hypot(x - eye.x, y - eye.y) > 0.05) moving = true;
    });
    return moving;
  }

  private draw(): void {
    const { bodies, size } = this.pile!;
    this.faces().forEach(({ nativeElement: { style } }, i) => {
      const { x, y, angle } = bodies[i];
      style.transform = `translate(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px) rotate(${angle.toFixed(3)}rad)`;
      style.visibility = 'visible';
      style.setProperty('--look', `${this.eyes[i].x.toFixed(2)}px ${this.eyes[i].y.toFixed(2)}px`);
    });
  }

  private point(event: PointerEvent): { x: number; y: number } {
    const rect = this.stage().nativeElement.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
}
