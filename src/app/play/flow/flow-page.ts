import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { animationLoop } from '../../core/animation-loop';
import { LanguageService } from '../../core/language.service';
import { ThemeService } from '../../core/theme.service';
import { CanvasSurface, mix } from '../canvas-surface';
import { PlayShell } from '../play-shell';
import { FlowModel, Stroke } from './flow-model';

/**
 * Flow (Stitch play_flow_* and state_flow_drawing): a free drawing surface whose lines fade away
 * from their tail. Several fingers can draw at once. Keyboard: arrow keys move a pen that draws
 * (Shift for longer steps), Enter or Space lifts it to start a new line. Clear empties the surface.
 */
@Component({
  selector: 'app-flow-page',
  imports: [PlayShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = i18n.t();
    <app-play-shell [title]="t.names.flow" [hint]="t.play.flow.hint" [backLabel]="t.names.play">
      <button tool type="button" class="btn-pill" (click)="clear()">{{ t.common.clear }}</button>
      <div class="relative w-full max-w-[780px]">
        <canvas
          #canvas
          class="stage block cursor-crosshair"
          tabindex="0"
          role="application"
          [attr.aria-label]="t.play.flow.stage"
          aria-describedby="flow-keys"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerEnd($event)"
          (pointercancel)="onPointerEnd($event)"
          (keydown)="onKeydown($event)"
          (blur)="liftPen()"
        ></canvas>
        <span
          class="pointer-events-none absolute inset-x-0 bottom-6 text-center text-body-md text-muted transition-opacity duration-surface-enter"
          [class.opacity-0]="touched()"
          aria-hidden="true"
        >
          {{ t.play.flow.empty }}
        </span>
      </div>
      <p id="flow-keys" class="sr-only">{{ t.play.flow.keys }}</p>
    </app-play-shell>
  `,
})
export class FlowPage {
  protected readonly i18n = inject(LanguageService);
  private readonly theme = inject(ThemeService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  /** True once the user has drawn; the "Draw anywhere." hint returns after Clear. */
  protected readonly touched = signal(false);

  private surface?: CanvasSurface;
  private readonly model = new FlowModel();
  private readonly active = new Map<number, Stroke>();
  private readonly drawing = new Set<Stroke>();
  private pen?: { x: number; y: number; stroke?: Stroke };
  private readonly loop = animationLoop((dt) => this.frame(dt));

  constructor() {
    afterNextRender(() => {
      let first = true;
      this.surface = new CanvasSurface(this.canvas().nativeElement, (surface) => {
        this.surface = surface;
        this.model.scale = Math.min(1.4, Math.max(1, surface.width / 342));
        if (first) this.model.addDemo(surface.width, surface.height);
        first = false;
        this.draw();
        this.loop.wake();
      });
    });
    effect(() => {
      this.theme.dark();
      this.surface?.readInk();
      this.draw();
    });
    inject(DestroyRef).onDestroy(() => this.surface?.destroy());
  }

  protected clear(): void {
    this.model.clear();
    this.active.clear();
    this.drawing.clear();
    this.pen = undefined;
    this.touched.set(false);
    this.draw();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (!this.surface || (event.pointerType === 'mouse' && event.button !== 0)) return;
    this.canvas().nativeElement.setPointerCapture?.(event.pointerId);
    const point = this.surface.point(event);
    const stroke = this.model.begin(point.x, point.y);
    this.active.set(event.pointerId, stroke);
    this.drawing.add(stroke);
    this.touched.set(true);
    this.loop.wake();
  }

  protected onPointerMove(event: PointerEvent): void {
    const stroke = this.active.get(event.pointerId);
    if (!stroke || !this.surface) return;
    // Coalesced events keep fast strokes smooth on high-rate touch screens.
    const events = event.getCoalescedEvents?.() ?? [];
    for (const sample of events.length ? events : [event]) {
      const point = this.surface.point(sample);
      this.model.extend(stroke, point.x, point.y);
    }
    this.loop.wake();
  }

  protected onPointerEnd(event: PointerEvent): void {
    const stroke = this.active.get(event.pointerId);
    if (stroke) this.drawing.delete(stroke);
    this.active.delete(event.pointerId);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.surface) return;
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
      if (this.pen?.stroke) event.preventDefault();
      this.liftPen();
      return;
    }
    const step = event.shiftKey ? 30 : 10;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = delta[event.key];
    if (!move) return;
    event.preventDefault();
    const { width, height } = this.surface;
    const pen = (this.pen ??= { x: width / 2, y: height / 2 });
    if (!pen.stroke) {
      pen.stroke = this.model.begin(pen.x, pen.y);
      this.drawing.add(pen.stroke);
      this.touched.set(true);
    }
    pen.x = Math.min(Math.max(pen.x + move[0], 4), width - 4);
    pen.y = Math.min(Math.max(pen.y + move[1], 4), height - 4);
    this.model.extend(pen.stroke, pen.x, pen.y);
    this.loop.wake();
  }

  /** Ends the keyboard line; the next arrow key starts a new one from the same place. */
  protected liftPen(): void {
    if (this.pen?.stroke) this.drawing.delete(this.pen.stroke);
    if (this.pen) this.pen.stroke = undefined;
    this.draw();
  }

  private frame(dt: number): boolean {
    const visible = this.model.step(dt, this.drawing);
    this.draw();
    return visible || this.drawing.size > 0;
  }

  private draw(): void {
    const surface = this.surface;
    if (!surface) return;
    const ctx = surface.context;
    const ink = surface.ink.rgb;
    surface.clear();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of this.model.strokes) {
      const points = stroke.points;
      if (points.length === 1 && this.drawing.has(stroke)) {
        // A dot where the line starts, so a tap shows something.
        const p = points[0];
        ctx.fillStyle = mix(surface.ink, this.model.alpha(stroke, p));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      // One piece per point, from the midpoint before it to the midpoint after it, curving
      // through the point itself, with that point's width and fade.
      const last = points.length - 1;
      for (let i = 0; i <= last && last > 0; i++) {
        const p = points[i];
        const prev = points[i - 1];
        const next = points[i + 1];
        const start = prev ? { x: (prev.x + p.x) / 2, y: (prev.y + p.y) / 2 } : p;
        const end = next ? { x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 } : p;
        ctx.strokeStyle = mix(surface.ink, this.model.alpha(stroke, p));
        ctx.lineWidth = p.w;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        if (prev && next) ctx.quadraticCurveTo(p.x, p.y, end.x, end.y);
        else ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    }

    // Keyboard pen position.
    if (this.pen && document.activeElement === this.canvas().nativeElement) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(${ink}, 0.6)`;
      ctx.beginPath();
      ctx.arc(this.pen.x, this.pen.y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
