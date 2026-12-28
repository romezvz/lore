import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { fill } from '../content/journey';
import { MotionService } from '../core/motion.service';
import { Fate, Load } from './journey';

/** Speed (px/ms) or distance (px) that counts as throwing something away. */
const THROW_SPEED = 0.55;
const THROW_DISTANCE = 85;
/** Stopping this long (ms) before letting go takes the push away. */
const PAUSE = 80;
const TILT = [-2.5, 2, -1.2, 2.6, -1.8];

interface Hold {
  id: number;
  element: HTMLElement;
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  time: number;
  vx: number;
  vy: number;
  travel: number;
}

/**
 * What weighs, piled on the face. While it fills up, a tap takes one thing off. When it is time to
 * let go, each one can be thrown, dropped on one of the two zones, or chosen and sent with their
 * buttons (keyboard included). What is thrown breaks into its letters.
 */
@Component({
  selector: 'app-load-pile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', '[class.sorting]': 'zones()' },
  template: `
    @for (load of loads(); track load.id) {
      <button
        #pill
        type="button"
        class="focus-ring"
        [class.chosen]="chosen() === load.id"
        [style.rotate.deg]="tilt[load.id % tilt.length]"
        [attr.data-id]="load.id"
        [attr.aria-label]="zones() ? null : label(load)"
        [attr.aria-pressed]="zones() ? chosen() === load.id : null"
        (pointerdown)="grab($event, load.id)"
        (pointermove)="drag($event)"
        (pointerup)="release($event)"
        (pointercancel)="drop()"
        (click)="press(load.id)"
      >
        {{ load.text }}
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap-reverse;
      align-content: flex-start;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-height: 44px;
      max-width: 380px;
      position: relative;
      z-index: 3;
    }
    button {
      @apply min-h-11 min-w-11 max-w-[300px] select-none rounded-full bg-primary px-4 py-2.5 text-center font-display text-[15px] font-semibold leading-5 text-on-primary;
      overflow-wrap: anywhere;
      box-shadow: 0 0 0 2px rgb(var(--color-background));
      animation: land 480ms cubic-bezier(0.3, 0.7, 0.4, 1) both;
    }
    :host(.sorting) button {
      cursor: grab;
      touch-action: none;
      animation: none;
    }
    button.chosen {
      outline: 2px solid rgb(var(--color-primary));
      outline-offset: 4px;
    }
    button.held {
      position: relative;
      z-index: 9;
      cursor: grabbing;
    }
    @keyframes land {
      from {
        transform: translateY(-70px);
        opacity: 0;
      }
      70% {
        transform: translateY(5px);
        opacity: 1;
      }
    }
  `,
})
export class LoadPile {
  readonly loads = input.required<readonly Load[]>();
  readonly removeLabel = input.required<string>();
  /** Where things go when it is time to let go; without them, a tap takes one off. */
  readonly zones = input<Record<Fate, HTMLElement> | null>(null);

  readonly removed = output<number>();
  readonly decided = output<{ id: number; fate: Fate }>();
  /** The zone under the one being dragged. */
  readonly over = output<Fate | null>();

  protected readonly tilt = TILT;
  protected readonly picked = signal<number | null>(null);
  protected readonly chosen = computed(() =>
    this.loads().some((load) => load.id === this.picked()) ? this.picked() : null,
  );
  private readonly pills = viewChildren<ElementRef<HTMLElement>>('pill');
  private readonly motion = inject(MotionService);
  private hold: Hold | null = null;
  /** A drag also ends in a click, which must not choose anything. */
  private dragged = false;
  private places = new Map<string, DOMRect>();

  constructor() {
    // Those that stay slide to their new place.
    afterRenderEffect(() => {
      this.loads();
      if (!this.places.size) return;
      for (const { nativeElement: pill } of this.pills()) {
        const before = this.places.get(pill.dataset['id']!);
        const now = pill.getBoundingClientRect();
        if (before && (before.x !== now.x || before.y !== now.y))
          this.animate(
            pill,
            [
              { transform: `translate(${before.x - now.x}px, ${before.y - now.y}px)` },
              { transform: 'none' },
            ],
            420,
            'cubic-bezier(0.22, 1, 0.36, 1)',
          );
      }
      this.places.clear();
    });
  }

  protected label(load: Load): string {
    return fill(this.removeLabel(), { x: load.text });
  }

  /** From the zone buttons: the chosen one or, if there is none, the first. */
  send(fate: Fate): void {
    const id = this.chosen() ?? this.loads()[0]?.id;
    if (id !== undefined) this.decide(id, fate, (Math.random() - 0.5) * 2, -1);
  }

  /** Whether the person has picked one by hand. */
  hasChosen(): boolean {
    return this.chosen() !== null;
  }

  protected press(id: number): void {
    if (this.dragged) {
      this.dragged = false;
      return;
    }
    if (this.zones()) this.picked.set(this.chosen() === id ? null : id);
    else {
      this.remember();
      this.removed.emit(id);
    }
  }

  protected grab(event: PointerEvent, id: number): void {
    this.dragged = false;
    if (!this.zones() || event.button !== 0 || this.hold) return;
    const element = event.currentTarget as HTMLElement;
    element.setPointerCapture(event.pointerId);
    element.getAnimations?.().forEach((animation) => animation.cancel());
    element.classList.add('held');
    const { clientX: x, clientY: y, timeStamp: time } = event;
    this.hold = { id, element, x, y, lastX: x, lastY: y, time, vx: 0, vy: 0, travel: 0 };
  }

  protected drag(event: PointerEvent): void {
    const hold = this.hold;
    if (!hold || event.currentTarget !== hold.element) return;
    const dt = Math.max(1, event.timeStamp - hold.time);
    hold.vx = hold.vx * 0.6 + ((event.clientX - hold.lastX) / dt) * 0.4;
    hold.vy = hold.vy * 0.6 + ((event.clientY - hold.lastY) / dt) * 0.4;
    hold.lastX = event.clientX;
    hold.lastY = event.clientY;
    hold.time = event.timeStamp;
    const dx = hold.lastX - hold.x;
    const dy = hold.lastY - hold.y;
    hold.travel = Math.max(hold.travel, Math.hypot(dx, dy));
    hold.element.style.transform = `translate(${dx}px, ${dy}px)`;
    this.over.emit(this.zoneAt(hold.lastX, hold.lastY));
  }

  protected release(event: PointerEvent): void {
    const hold = this.hold;
    if (!hold) return;
    const dx = hold.lastX - hold.x;
    const dy = hold.lastY - hold.y;
    this.dragged = hold.travel >= 8;
    const zone = this.dragged ? this.zoneAt(hold.lastX, hold.lastY) : null;
    const speed = event.timeStamp - hold.time > PAUSE ? 0 : Math.hypot(hold.vx, hold.vy);
    const thrown = this.dragged && (speed > THROW_SPEED || Math.hypot(dx, dy) > THROW_DISTANCE);
    if (zone || thrown) {
      this.hold = null;
      this.over.emit(null);
      this.decide(hold.id, zone ?? 'out', dx, dy);
      return;
    }
    this.drop();
    this.animate(
      hold.element,
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
      380,
      'cubic-bezier(0.3, 1.4, 0.5, 1)',
    );
  }

  protected drop(): void {
    if (!this.hold) return;
    this.hold.element.classList.remove('held');
    this.hold.element.style.transform = '';
    this.hold = null;
    this.over.emit(null);
  }

  private decide(id: number, fate: Fate, dx: number, dy: number): void {
    const pill = this.pills().find((ref) => ref.nativeElement.dataset['id'] === `${id}`);
    if (fate === 'out' && pill) this.scatter(pill.nativeElement, dx, dy);
    this.remember();
    this.places.delete(`${id}`);
    this.picked.set(null);
    this.decided.emit({ id, fate });
  }

  private zoneAt(x: number, y: number): Fate | null {
    const zones = this.zones();
    if (!zones) return null;
    for (const fate of ['kept', 'out'] as const) {
      const box = zones[fate].getBoundingClientRect();
      if (x > box.left && x < box.right && y > box.top - 14 && y < box.bottom + 14) return fate;
    }
    return null;
  }

  private remember(): void {
    this.places = new Map(
      this.pills().map(({ nativeElement: pill }) => [
        pill.dataset['id']!,
        pill.getBoundingClientRect(),
      ]),
    );
  }

  private animate(element: HTMLElement, frames: Keyframe[], duration: number, easing: string) {
    if (this.motion.reduced() || typeof element.animate !== 'function') return;
    element.animate(frames, { duration, easing });
  }

  /** The words come apart: every letter leaves on its own, the way it was thrown. */
  private scatter(pill: HTMLElement, dx: number, dy: number): void {
    const text = pill.firstChild;
    if (this.motion.reduced() || !text || typeof pill.animate !== 'function') return;
    const distance = Math.hypot(dx, dy) || 1;
    const style = getComputedStyle(pill);
    const range = document.createRange();
    let end = 0;
    for (const character of text.textContent ?? '') {
      const start = end;
      end += character.length;
      if (!character.trim()) continue;
      range.setStart(text, start);
      range.setEnd(text, end);
      const box = range.getBoundingClientRect();
      const letter = document.createElement('span');
      letter.textContent = character;
      letter.setAttribute('aria-hidden', 'true');
      Object.assign(letter.style, {
        position: 'fixed',
        left: `${box.left}px`,
        top: `${box.top}px`,
        zIndex: '20',
        pointerEvents: 'none',
        font: style.font,
        color: style.backgroundColor,
      });
      document.body.append(letter);
      const reach = (0.6 + Math.random() * 0.8) * 190;
      const x = (dx / distance) * reach + (Math.random() - 0.5) * 110;
      const y = (dy / distance) * reach + (Math.random() - 0.5) * 110;
      const flight = letter.animate(
        [
          { transform: 'none', opacity: 1 },
          {
            transform: `translate(${x}px, ${y}px) rotate(${(Math.random() - 0.5) * 260}deg)`,
            opacity: 0,
          },
        ],
        {
          duration: 750 + Math.random() * 450,
          easing: 'cubic-bezier(0.16, 0.7, 0.4, 1)',
          fill: 'forwards',
        },
      );
      flight.onfinish = flight.oncancel = () => letter.remove();
    }
  }
}
