/**
 * Flow strokes, independent of the canvas so they can be tested. Every point remembers when it
 * was drawn and fades over `FADE_SECONDS`, so lines disappear progressively from their tail, even
 * while drawing. Width follows speed a little, like ink: slower is fuller.
 */

export const FADE_SECONDS = 6;
const DEMO_FADE_SECONDS = 5;

export interface StrokePoint {
  x: number;
  y: number;
  /** Seconds (model clock) when drawn. */
  t: number;
  /** Line width in CSS pixels. */
  w: number;
}

export interface Stroke {
  points: StrokePoint[];
  /** The faint sample line shown on arrival (Stitch). */
  demo?: boolean;
}

export class FlowModel {
  strokes: Stroke[] = [];
  /** Model clock in seconds, advanced by `step`. */
  now = 0;

  constructor(public scale = 1) {}

  get empty(): boolean {
    return this.strokes.length === 0;
  }

  begin(x: number, y: number): Stroke {
    const stroke: Stroke = { points: [{ x, y, t: this.now, w: 3.2 * this.scale }] };
    this.strokes.push(stroke);
    return stroke;
  }

  /** Adds a point if it moved enough; returns whether it was added. */
  extend(stroke: Stroke, x: number, y: number): boolean {
    const last = stroke.points[stroke.points.length - 1];
    const distance = Math.hypot(x - last.x, y - last.y);
    if (distance < 2) return false;
    const elapsed = Math.max(this.now - last.t, 1 / 240);
    const speed = distance / elapsed; // px per second
    const target = Math.min(3.4, Math.max(1.6, 3.4 - speed * 0.0018)) * this.scale;
    stroke.points.push({ x, y, t: this.now, w: last.w + (target - last.w) * 0.35 });
    return true;
  }

  /** The sample stroke across the middle of the stage, from the Stitch flow screen. */
  addDemo(width: number, height: number): void {
    const path = [
      [0.19, 0.55],
      [0.27, 0.44],
      [0.4, 0.37],
      [0.54, 0.45],
      [0.67, 0.52],
      [0.8, 0.41],
      [0.85, 0.34],
    ];
    const points: StrokePoint[] = [];
    path.forEach(([px, py], i) =>
      points.push({ x: px * width, y: py * height, t: this.now + i * 0.08, w: 2.2 * this.scale }),
    );
    this.strokes.push({ points, demo: true });
  }

  alpha(stroke: Stroke, point: StrokePoint): number {
    const fade = stroke.demo ? DEMO_FADE_SECONDS : FADE_SECONDS;
    const life = 1 - (this.now - point.t) / fade;
    return Math.max(0, Math.min(stroke.demo ? 0.4 : 0.85, life * (stroke.demo ? 0.45 : 1)));
  }

  /** Advances the clock and drops faded points. Returns true while anything is visible. */
  step(dt: number, drawing: ReadonlySet<Stroke>): boolean {
    this.now += dt;
    this.strokes = this.strokes.filter((stroke) => {
      const fade = stroke.demo ? DEMO_FADE_SECONDS : FADE_SECONDS;
      // Keep the last point of a stroke still being drawn, so it can continue.
      const keepFrom = drawing.has(stroke) ? stroke.points.length - 1 : stroke.points.length;
      let first = 0;
      while (first < keepFrom && this.now - stroke.points[first].t > fade) first++;
      if (first) stroke.points.splice(0, first);
      return stroke.points.length > 0;
    });
    return this.strokes.length > 0;
  }

  clear(): void {
    this.strokes = [];
  }
}
