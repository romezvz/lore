import { Emotion } from '../content/emotions';

/**
 * The nine faces as points, so one can turn into another. Same drawings as ui/face.ts (a test
 * compares them), on the same 96-unit canvas.
 */

type Point = readonly [number, number];

const circle = (x: number, y: number, r: number) => `M${x} ${y - r}a${r} ${r} 0 1 1 -.01 0Z`;
const pill = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const dot = (x: number, y: number) => `M${x} ${y}h.01`;

interface Drawing {
  body: string;
  left: string;
  right: string;
  eyes: number;
  mouth: string;
  lips: number;
  outline?: number;
  /** The two pale circles behind Overwhelmed. */
  ghosts?: boolean;
}

export const DRAWINGS: Record<Emotion, Drawing> = {
  happy: {
    body: 'M48 8 C61 8 69 17 76 23 C84 30 88 38 88 48 C88 60 81 68 74 75 C67 82 59 88 48 88 C37 88 29 82 22 75 C15 68 8 60 8 48 C8 38 12 30 20 23 C27 17 35 8 48 8 Z',
    left: dot(37, 43),
    right: dot(59, 43),
    eyes: 8,
    mouth: 'M35 55 Q48 66 61 55',
    lips: 4.5,
  },
  calm: {
    body: circle(48, 48, 38),
    left: 'M31 44 Q36 39 41 44',
    right: 'M55 44 Q60 39 65 44',
    eyes: 4,
    mouth: 'M40 58 Q48 63 56 58',
    lips: 4,
  },
  neutral: {
    body: pill(12, 12, 72, 72, 26),
    left: dot(37, 44),
    right: dot(59, 44),
    eyes: 7.6,
    mouth: 'M38 59 H58',
    lips: 4.2,
  },
  sad: {
    body: 'M48 12 C63 12 79 34 79 56 C79 74 66 86 48 86 C30 86 17 74 17 56 C17 34 33 12 48 12 Z',
    left: dot(37, 49),
    right: dot(59, 49),
    eyes: 7.2,
    mouth: 'M38 66 Q48 59 58 66',
    lips: 4,
  },
  anxious: {
    body: 'M46 11 C64 10 81 23 84 41 C87 58 76 79 56 84 C36 89 15 76 12 56 C9 37 24 12 46 11 Z',
    left: dot(36, 44),
    right: dot(58, 42),
    eyes: 8,
    mouth: 'M34 60 Q41 55 48 60 T62 59',
    lips: 4,
  },
  stressed: {
    body: 'M22 18 C36 25 60 25 74 18 C85 28 85 68 74 78 C60 71 36 71 22 78 C11 68 11 28 22 18 Z',
    left: 'M31 40 L40 44 L31 48',
    right: 'M65 40 L56 44 L65 48',
    eyes: 3.8,
    mouth: 'M38 60 H58',
    lips: 4,
  },
  overwhelmed: {
    body: circle(48, 54, 31),
    left: dot(38, 50),
    right: dot(58, 50),
    eyes: 7.2,
    mouth: 'M48 59.2 a4.8 4.8 0 1 1 -.01 0',
    lips: 3.6,
    ghosts: true,
  },
  tired: {
    body: pill(8, 24, 80, 50, 25),
    left: 'M29 46 H40',
    right: 'M56 46 H67',
    eyes: 4,
    mouth: 'M43 59 H53',
    lips: 3.8,
  },
  angry: {
    body: 'M48 13 L76 26 L84 53 L70 79 L48 84 L26 79 L12 53 L20 26 Z',
    left: 'M31 40 L42 45',
    right: 'M65 40 L54 45',
    eyes: 4.2,
    mouth: 'M36 63 L48 57 L60 63',
    lips: 4.2,
    outline: 6,
  },
};

/** A face on its way between two, or at rest. */
export interface Shape {
  body: readonly Point[];
  left: readonly Point[];
  right: readonly Point[];
  eyes: number;
  mouth: readonly Point[];
  lips: number;
  outline: number;
  ghosts: number;
}

const EYE_POINTS = 9;
const MOUTH_POINTS = 25;
const BODY_POINTS = 144;

const cache = new Map<Emotion, Shape>();

/** The face as points. Null where SVG paths cannot be measured (unit tests). */
export function shapeOf(emotion: Emotion): Shape | null {
  const known = cache.get(emotion);
  if (known) return known;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  if (typeof path.getTotalLength !== 'function') return null;

  const sample = (d: string, count: number): Point[] => {
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    return Array.from({ length: count }, (_, i) => {
      const { x, y } = path.getPointAtLength((length * i) / (count - 1));
      return [x, y] as const;
    });
  };
  /** Bodies go round by angle, so every face starts and turns the same way. */
  const ring = (d: string): Point[] => {
    const turn = Math.PI * 2;
    const points = sample(d, 1200)
      .map((p) => ({ p, angle: (Math.atan2(p[1] - 50, p[0] - 48) + turn) % turn }))
      .sort((a, b) => a.angle - b.angle);
    let j = 0;
    return Array.from({ length: BODY_POINTS }, (_, i) => {
      while (j < points.length - 1 && points[j].angle < (i / BODY_POINTS) * turn) j++;
      return points[j].p;
    });
  };

  const drawing = DRAWINGS[emotion];
  const shape: Shape = {
    body: ring(drawing.body),
    left: sample(drawing.left, EYE_POINTS),
    right: sample(drawing.right, EYE_POINTS),
    eyes: drawing.eyes,
    mouth: sample(drawing.mouth, MOUTH_POINTS),
    lips: drawing.lips,
    outline: drawing.outline ?? 0,
    ghosts: drawing.ghosts ? 1 : 0,
  };
  cache.set(emotion, shape);
  return shape;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPoints = (a: readonly Point[], b: readonly Point[], t: number): Point[] =>
  a.map((p, i) => [mix(p[0], b[i][0], t), mix(p[1], b[i][1], t)]);
const height = (points: readonly Point[]) =>
  points.reduce((sum, p) => sum + p[1], 0) / points.length;

/**
 * A round mouth and a line have no good shape in between: one closes to a dot and the other opens
 * from it.
 */
function mixMouths(a: readonly Point[], b: readonly Point[], t: number): Point[] {
  const from = t < 0.5 ? a : b;
  const size = Math.abs(t - 0.5) * 2;
  const y = height(from);
  const at = mix(height(a), height(b), t);
  return from.map((p) => [48 + (p[0] - 48) * size, at + (p[1] - y) * size]);
}

export function mixShapes(a: Shape, b: Shape, t: number): Shape {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    body: mixPoints(a.body, b.body, t),
    left: mixPoints(a.left, b.left, t),
    right: mixPoints(a.right, b.right, t),
    eyes: mix(a.eyes, b.eyes, t),
    mouth: a.ghosts !== b.ghosts ? mixMouths(a.mouth, b.mouth, t) : mixPoints(a.mouth, b.mouth, t),
    lips: mix(a.lips, b.lips, t),
    outline: mix(a.outline, b.outline, t),
    ghosts: mix(a.ghosts, b.ghosts, t),
  };
}

export const toPath = (points: readonly Point[], closed = false): string =>
  'M' + points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L') + (closed ? 'Z' : '');
