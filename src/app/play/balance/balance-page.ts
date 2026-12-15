import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { animationLoop } from '../../core/animation-loop';
import { LanguageService } from '../../core/language.service';
import { MotionService } from '../../core/motion.service';
import { PlayShell } from '../play-shell';
import {
  SHAPES,
  Stage,
  centre,
  clampToStage,
  glide,
  initialStates,
  overlapping,
  stageScale,
} from './balance-model';

interface Drag {
  index: number;
  grabX: number;
  grabY: number;
  lastX: number;
  lastY: number;
  lastTime: number;
}

/**
 * Balance (Stitch play_balance_* and state_balance_dragging): six soft geometric and organic
 * forms to drag, overlap and rearrange. The shape being moved comes to the front with a dashed
 * halo; released shapes glide to rest (not with reduced motion). Several fingers can move
 * different shapes at once. Keyboard (final audit fix 4): every shape is focusable; arrow keys
 * move it (Shift for bigger steps). Reset puts everything back.
 */
@Component({
  selector: 'app-balance-page',
  imports: [PlayShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = i18n.t();
    <app-play-shell
      [title]="t.names.balance"
      [hint]="t.play.balance.hint"
      [backLabel]="t.names.play"
    >
      <button tool type="button" class="btn-pill" (click)="reset()">{{ t.common.reset }}</button>
      <svg
        #stage
        class="stage block text-primary"
        [attr.viewBox]="'0 0 ' + size().width + ' ' + size().height"
        role="group"
        [attr.aria-label]="t.play.balance.stage"
        aria-describedby="balance-keys"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerEnd($event)"
        (pointercancel)="onPointerEnd($event)"
      >
        @for (shape of view(); track shape.index) {
          @let spec = shape.spec;
          <g
            class="cursor-grab outline-none"
            [class.cursor-grabbing]="shape.dragging"
            [attr.transform]="'translate(' + shape.x + ' ' + shape.y + ') scale(' + scale() + ')'"
            tabindex="0"
            role="button"
            [attr.aria-roledescription]="t.play.balance.shape"
            [attr.aria-label]="t.play.balance.shapes[shape.index]"
            [attr.data-shape]="shape.index"
            (pointerdown)="onPointerDown($event, shape.index)"
            (keydown)="onKeydown($event, shape.index)"
            (focus)="focused.set(shape.index)"
            (blur)="focused.set(-1)"
          >
            @if (shape.halo) {
              <circle
                [attr.r]="(spec.hw ?? spec.r) + 8"
                fill="none"
                stroke="currentColor"
                stroke-width="1.2"
                stroke-dasharray="4 4"
                opacity="0.45"
                vector-effect="non-scaling-stroke"
              />
            }
            <g class="transition-opacity duration-surface-enter" [attr.opacity]="shape.opacity">
              @switch (spec.kind) {
                @case ('circle') {
                  <circle [attr.r]="spec.r" fill="currentColor" />
                }
                @case ('ring') {
                  <circle
                    [attr.r]="spec.r"
                    fill="currentColor"
                    fill-opacity="0"
                    stroke="currentColor"
                    stroke-width="2"
                    vector-effect="non-scaling-stroke"
                  />
                }
                @case ('pill') {
                  <rect
                    [attr.x]="-spec.hw!"
                    [attr.y]="-spec.r"
                    [attr.width]="spec.hw! * 2"
                    [attr.height]="spec.r * 2"
                    [attr.rx]="spec.r"
                    fill="currentColor"
                  />
                }
                @case ('blob') {
                  <path
                    fill="currentColor"
                    [attr.transform]="'scale(' + spec.r / 40 + ') translate(-48 -48)'"
                    d="M48 8 C61 8 69 17 76 23 C84 30 88 38 88 48 C88 60 81 68 74 75 C67 82 59 88 48 88 C37 88 29 82 22 75 C15 68 8 60 8 48 C8 38 12 30 20 23 C27 17 35 8 48 8 Z"
                  />
                }
              }
            </g>
          </g>
        }
      </svg>
      <p id="balance-keys" class="sr-only">{{ t.play.balance.keys }}</p>
    </app-play-shell>
  `,
})
export class BalancePage {
  protected readonly i18n = inject(LanguageService);
  private readonly motion = inject(MotionService);
  private readonly stageRef = viewChild.required<ElementRef<SVGSVGElement>>('stage');

  protected readonly size = signal({ width: 342, height: 480 });
  protected readonly scale = computed(() => stageScale(this.size().width, this.size().height));
  protected readonly focused = signal(-1);

  private states = initialStates();
  /** Paint order: last is on top. */
  private readonly order = signal(SHAPES.map((_, i) => i));
  private readonly drags = new Map<number, Drag>();
  /** Bumped whenever positions change, to re-render. */
  private readonly version = signal(0);
  private readonly loop = animationLoop((dt) => this.frame(dt));
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  protected readonly view = computed(() => {
    this.version();
    const stage = this.stage();
    const dragging = new Set([...this.drags.values()].map((drag) => drag.index));
    const focused = this.focused();
    return this.order().map((index) => {
      const spec = SHAPES[index];
      const c = centre(spec, this.states[index], stage);
      const active = dragging.has(index);
      const lift = active ? 0.1 : overlapping(this.states, stage, index) ? 0.14 : 0;
      return {
        index,
        spec,
        x: +c.x.toFixed(1),
        y: +c.y.toFixed(1),
        dragging: active,
        halo: active || focused === index,
        opacity: Math.min(1, spec.opacity + lift),
      };
    });
  });

  constructor() {
    afterNextRender(() => {
      const element = this.stageRef().nativeElement;
      const measure = () => {
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        this.size.set({ width: Math.round(rect.width), height: Math.round(rect.height) });
        const stage = this.stage();
        this.states.forEach((state, i) => clampToStage(SHAPES[i], state, stage));
        this.version.update((v) => v + 1);
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected reset(): void {
    this.drags.clear();
    this.states = initialStates();
    this.order.set(SHAPES.map((_, i) => i));
    this.loop.stop();
    this.version.update((v) => v + 1);
  }

  protected onPointerDown(event: PointerEvent, index: number): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    this.stageRef().nativeElement.setPointerCapture?.(event.pointerId);
    const point = this.point(event);
    const c = centre(SHAPES[index], this.states[index], this.stage());
    this.drags.set(event.pointerId, {
      index,
      grabX: point.x - c.x,
      grabY: point.y - c.y,
      lastX: point.x,
      lastY: point.y,
      lastTime: event.timeStamp,
    });
    const state = this.states[index];
    state.vx = 0;
    state.vy = 0;
    // Bring to the front.
    this.order.update((order) => [...order.filter((i) => i !== index), index]);
    // Keep keyboard focus in step with the grabbed shape (moving it in the DOM drops focus).
    afterNextRender(
      () =>
        this.stageRef()
          .nativeElement.querySelector<SVGGElement>(`[data-shape="${index}"]`)
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
    this.version.update((v) => v + 1);
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drags.get(event.pointerId);
    if (!drag) return;
    const point = this.point(event);
    const stage = this.stage();
    const spec = SHAPES[drag.index];
    const state = this.states[drag.index];
    const base = centre(spec, { x: 0, y: 0, vx: 0, vy: 0 }, stage);
    state.x = point.x - drag.grabX - base.x;
    state.y = point.y - drag.grabY - base.y;
    clampToStage(spec, state, stage);
    // Velocity in pixels per 1/60 s, smoothed, for the glide after release.
    const frames = Math.max((event.timeStamp - drag.lastTime) / (1000 / 60), 0.5);
    state.vx = state.vx * 0.5 + ((point.x - drag.lastX) / frames) * 0.5;
    state.vy = state.vy * 0.5 + ((point.y - drag.lastY) / frames) * 0.5;
    drag.lastX = point.x;
    drag.lastY = point.y;
    drag.lastTime = event.timeStamp;
    this.version.update((v) => v + 1);
  }

  protected onPointerEnd(event: PointerEvent): void {
    const drag = this.drags.get(event.pointerId);
    if (!drag) return;
    this.drags.delete(event.pointerId);
    const state = this.states[drag.index];
    // A pause before letting go means no throw.
    if (this.motion.reduced() || event.timeStamp - drag.lastTime > 80) {
      state.vx = 0;
      state.vy = 0;
    }
    this.version.update((v) => v + 1);
    this.loop.wake();
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    const step = event.shiftKey ? 32 : 8;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = delta[event.key];
    if (!move) return;
    event.preventDefault();
    const state = this.states[index];
    state.x += move[0];
    state.y += move[1];
    state.vx = 0;
    state.vy = 0;
    clampToStage(SHAPES[index], state, this.stage());
    this.version.update((v) => v + 1);
  }

  private stage(): Stage {
    const { width, height } = this.size();
    return { width, height, scale: this.scale() };
  }

  /** Pointer position in stage pixels (the viewBox matches the element size). */
  private point(event: PointerEvent): { x: number; y: number } {
    const rect = this.stageRef().nativeElement.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private frame(dt: number): boolean {
    const held = new Set([...this.drags.values()].map((drag) => drag.index));
    const moving = glide(SHAPES, this.states, this.stage(), dt, held);
    if (moving) this.version.update((v) => v + 1);
    return moving;
  }
}
