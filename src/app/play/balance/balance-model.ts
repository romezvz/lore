/**
 * Balance shapes and their motion, independent of the SVG so they can be tested. Positions are
 * offsets from the stage centre in the 342 × 480 mobile reference (Stitch play_balance), scaled
 * to the stage; `x`/`y` are the user's displacement in stage pixels.
 */

export type ShapeKind = 'circle' | 'ring' | 'pill' | 'blob';

export interface ShapeSpec {
  kind: ShapeKind;
  /** Offset of the centre from the stage centre (reference pixels). */
  dx: number;
  dy: number;
  /** Radius (circles, ring, blob) or half-height (pill). */
  r: number;
  /** Half-width (pill only). */
  hw?: number;
  opacity: number;
}

export const SHAPES: readonly ShapeSpec[] = [
  { kind: 'circle', dx: -39, dy: -45, r: 52, opacity: 0.18 },
  { kind: 'circle', dx: 35, dy: 5, r: 44, opacity: 0.88 },
  { kind: 'pill', dx: 0, dy: 75, r: 23, hw: 55, opacity: 0.34 },
  { kind: 'ring', dx: 11, dy: -100, r: 28, opacity: 0.55 },
  { kind: 'circle', dx: -73, dy: 30, r: 22, opacity: 0.6 },
  { kind: 'blob', dx: 82, dy: -72, r: 26, opacity: 0.45 },
];

export interface ShapeState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function initialStates(): ShapeState[] {
  return SHAPES.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
}

export interface Stage {
  width: number;
  height: number;
  scale: number;
}

export function stageScale(width: number, height: number): number {
  return Math.min(1.35, Math.max(0.8, Math.min(width / 342, height / 480)));
}

/** Centre of a shape on the stage. */
export function centre(spec: ShapeSpec, state: ShapeState, stage: Stage): { x: number; y: number } {
  return {
    x: stage.width / 2 + spec.dx * stage.scale + state.x,
    y: stage.height / 2 + spec.dy * stage.scale + state.y,
  };
}

/** Half extents of a shape (for bounds). */
export function extent(spec: ShapeSpec, scale: number): { x: number; y: number } {
  return { x: (spec.hw ?? spec.r) * scale, y: spec.r * scale };
}

/**
 * Keeps a shape's centre inside the stage with a margin, so at least part of it is always
 * visible and reachable. Returns which axes were clamped.
 */
export function clampToStage(
  spec: ShapeSpec,
  state: ShapeState,
  stage: Stage,
): { x: boolean; y: boolean } {
  const c = centre(spec, state, stage);
  const margin = Math.min(extent(spec, stage.scale).x, extent(spec, stage.scale).y) * 0.6;
  const minX = margin;
  const maxX = stage.width - margin;
  const minY = margin;
  const maxY = stage.height - margin;
  const cx = Math.min(Math.max(c.x, minX), maxX);
  const cy = Math.min(Math.max(c.y, minY), maxY);
  state.x += cx - c.x;
  state.y += cy - c.y;
  return { x: cx !== c.x, y: cy !== c.y };
}

/** Glide after release: friction plus a soft bounce at the edges. Returns true while moving. */
export function glide(
  specs: readonly ShapeSpec[],
  states: ShapeState[],
  stage: Stage,
  dt: number,
  held: ReadonlySet<number>,
): boolean {
  const steps = Math.max(1, Math.min(4, Math.round(dt * 60)));
  let moving = false;
  states.forEach((state, i) => {
    if (held.has(i)) return;
    for (let s = 0; s < steps; s++) {
      if (Math.abs(state.vx) + Math.abs(state.vy) < 0.02) {
        state.vx = 0;
        state.vy = 0;
        break;
      }
      state.x += state.vx;
      state.y += state.vy;
      state.vx *= 0.9;
      state.vy *= 0.9;
      const hit = clampToStage(specs[i], state, stage);
      if (hit.x) state.vx *= -0.4;
      if (hit.y) state.vy *= -0.4;
      moving = true;
    }
  });
  return moving;
}

/** Whether two shapes overlap (approximated by their bounding circles, as in Stitch). */
export function overlapping(states: readonly ShapeState[], stage: Stage, i: number): boolean {
  const a = centre(SHAPES[i], states[i], stage);
  const ra = (SHAPES[i].hw ?? SHAPES[i].r) * stage.scale;
  return SHAPES.some((spec, j) => {
    if (i === j) return false;
    const b = centre(spec, states[j], stage);
    const rb = (spec.hw ?? spec.r) * stage.scale;
    return Math.hypot(a.x - b.x, a.y - b.y) < (ra + rb) * 0.85;
  });
}
