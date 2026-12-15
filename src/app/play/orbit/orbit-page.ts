import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { animationLoop } from '../../core/animation-loop';
import { LanguageService } from '../../core/language.service';
import { MotionService } from '../../core/motion.service';
import { ThemeService } from '../../core/theme.service';
import { CanvasSurface } from '../canvas-surface';
import { PlayShell } from '../play-shell';
import { OrbitModel, Pull, RINGS } from './orbit-model';

/** How long a keyboard-driven pull lasts after the last key press. */
const KEY_HOLD_MS = 2500;

/**
 * Orbit (Stitch play_orbit_* and state_orbit_active): particles on four orbital paths. Touch or
 * press to pull them; with a mouse they also follow the pointer on hover. Keyboard: arrow keys
 * move the pull (Shift for bigger steps), Escape lets go. Reset restores the initial composition.
 */
@Component({
  selector: 'app-orbit-page',
  imports: [PlayShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = i18n.t();
    <app-play-shell [title]="t.names.orbit" [hint]="t.play.orbit.hint" [backLabel]="t.names.play">
      <button tool type="button" class="btn-pill" (click)="reset()">{{ t.common.reset }}</button>
      <canvas
        #canvas
        class="stage block cursor-grab active:cursor-grabbing"
        tabindex="0"
        role="application"
        [attr.aria-label]="t.play.orbit.stage"
        aria-describedby="orbit-keys"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerEnd($event)"
        (pointercancel)="onPointerEnd($event)"
        (pointerleave)="onPointerLeave($event)"
        (keydown)="onKeydown($event)"
        (blur)="release()"
      ></canvas>
      <p id="orbit-keys" class="sr-only">{{ t.play.orbit.keys }}</p>
    </app-play-shell>
  `,
})
export class OrbitPage {
  protected readonly i18n = inject(LanguageService);
  private readonly motion = inject(MotionService);
  private readonly theme = inject(ThemeService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private surface?: CanvasSurface;
  private readonly model = new OrbitModel(342, 480);
  private readonly pull: Pull = { x: 0, y: 0, active: false };
  private pressed = false;
  private keyTimer = 0;
  private readonly loop = animationLoop((dt) => this.frame(dt));

  constructor() {
    afterNextRender(() => {
      this.surface = new CanvasSurface(this.canvas().nativeElement, (surface) => {
        this.surface = surface;
        this.model.width = surface.width;
        this.model.height = surface.height;
        this.draw();
        this.loop.wake();
      });
    });
    // Theme or motion change: new ink, and restart the loop (orbiting may resume).
    effect(() => {
      this.theme.dark();
      this.motion.reduced();
      this.surface?.readInk();
      this.draw();
      this.loop.wake();
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.keyTimer);
      this.surface?.destroy();
    });
  }

  protected reset(): void {
    this.model.reset();
    this.release();
    this.draw();
    this.loop.wake();
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pressed = true;
    this.canvas().nativeElement.setPointerCapture?.(event.pointerId);
    this.pullTo(event);
  }

  protected onPointerMove(event: PointerEvent): void {
    // A mouse pulls on hover; touch and pen only while pressed.
    if (this.pressed || event.pointerType === 'mouse') this.pullTo(event);
  }

  protected onPointerEnd(event: PointerEvent): void {
    this.pressed = false;
    if (event.pointerType !== 'mouse') this.release();
  }

  protected onPointerLeave(event: PointerEvent): void {
    if (!this.pressed && event.pointerType === 'mouse') this.release();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.pull.active) event.preventDefault();
      this.release();
      return;
    }
    const step = event.shiftKey ? 36 : 12;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = delta[event.key];
    if (!move) return;
    event.preventDefault();
    if (!this.pull.active) {
      // Start from the inner ring, to the right of the centre.
      this.pull.x = this.model.width / 2 + RINGS[0] * this.model.unit;
      this.pull.y = this.model.height / 2;
    }
    this.setPull(this.pull.x + move[0], this.pull.y + move[1]);
    clearTimeout(this.keyTimer);
    this.keyTimer = window.setTimeout(() => this.release(), KEY_HOLD_MS);
  }

  protected release(): void {
    this.pull.active = false;
    this.loop.wake();
  }

  private pullTo(event: PointerEvent): void {
    if (!this.surface) return;
    const point = this.surface.point(event);
    this.setPull(point.x, point.y);
  }

  private setPull(x: number, y: number): void {
    this.pull.x = Math.min(Math.max(x, 0), this.model.width);
    this.pull.y = Math.min(Math.max(y, 0), this.model.height);
    this.pull.active = true;
    this.loop.wake();
  }

  private frame(dt: number): boolean {
    const busy = this.model.step(dt, this.pull, !this.motion.reduced());
    this.draw();
    return busy;
  }

  private draw(): void {
    const surface = this.surface;
    if (!surface) return;
    const { context: ctx } = surface;
    const ink = surface.ink.rgb;
    const m = this.model;
    const s = m.scale;
    const field = m.field;
    surface.clear();

    ctx.lineWidth = 1.2;
    ctx.strokeStyle = `rgba(${ink}, ${0.14 + field * 0.14})`;
    for (const ring of RINGS) {
      ctx.beginPath();
      ctx.arc(m.cx, m.cy, ring * m.unit, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (field > 0.02) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${ink}, ${field * 0.18})`;
      ctx.beginPath();
      ctx.arc(this.pull.x, this.pull.y, 34 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(${ink}, ${field * 0.12})`;
      ctx.beginPath();
      ctx.arc(this.pull.x, this.pull.y, 12 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgb(${ink})`;
    ctx.beginPath();
    ctx.arc(m.cx, m.cy, (14 + field * 2) * s, 0, Math.PI * 2);
    ctx.fill();

    for (const p of m.particles) {
      const base = m.base(p);
      const x = base.x + p.ox;
      const y = base.y + p.oy;
      if (field > 0.05) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${ink}, ${field * 0.12})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(this.pull.x, this.pull.y);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${ink}, ${Math.min(1, p.alpha + field * 0.15)})`;
      ctx.beginPath();
      ctx.arc(x, y, (p.size + field * 1.2) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
