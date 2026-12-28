import { EMOTIONS, Emotion } from '../content/emotions';

/**
 * The pile of faces on the landing: nine soft bodies that fall, lean on each other and can be
 * dragged and thrown. Pure model, no DOM. Position-based: each step moves the bodies, pushes
 * overlaps apart and reads the speed back from what really moved, which keeps a pile stable.
 *
 * Each face is a few circles, in the 96-unit box the faces are drawn in, measured from its centre.
 */
type Circle = readonly [x: number, y: number, r: number];

const BODIES: Record<Emotion, readonly Circle[]> = {
  happy: [[0, 0, 39]],
  calm: [[0, 0, 38]],
  neutral: [
    [-10, -10, 26],
    [10, -10, 26],
    [-10, 10, 26],
    [10, 10, 26],
  ],
  sad: [
    [0, 7, 31],
    [0, -12, 24],
  ],
  anxious: [[0, 0, 37]],
  stressed: [
    [0, 0, 28],
    [-19, -15, 14],
    [19, -15, 14],
    [-19, 15, 14],
    [19, 15, 14],
  ],
  overwhelmed: [
    [0, 6, 31],
    [-10, -8, 28],
    [10, -10, 26],
  ],
  tired: [
    [-15, 1, 25],
    [0, 1, 25],
    [15, 1, 25],
  ],
  angry: [[0, 1, 38]],
};

/** Order in which they fall: neighbours differ in shape and mood. */
const FALL: readonly Emotion[] = [
  'tired',
  'happy',
  'stressed',
  'calm',
  'angry',
  'neutral',
  'sad',
  'overwhelmed',
  'anxious',
];

const SUBSTEPS = 10;
const FRICTION = 0.3;

export interface Body {
  readonly emotion: Emotion;
  x: number;
  y: number;
  /** Tilt in radians. */
  angle: number;
  vx: number;
  vy: number;
  spin: number;
  /** Where the pointer wants the body, while it is held. */
  target: { x: number; y: number } | null;
  /** Whether it rests on something in the current substep. */
  touching: boolean;
  /** Position before the current substep. */
  px: number;
  py: number;
  pangle: number;
}

/** Diameter of the faces for a stage: they fill its lower part, in one to three rows. */
export function faceSize(width: number, height: number): number {
  const share = width > height * 1.5 ? 0.098 : 0.083;
  return Math.round(Math.min(Math.sqrt(share * width * height), height * 0.54, 320));
}

export class Pile {
  /** In EMOTIONS order, as drawn. */
  readonly bodies: Body[];
  size: number;
  private calm = 0;
  /** Seconds since the last push: the longer, the thicker the air, so every pile comes to rest. */
  private awake = 0;
  /** Where each body was when it last moved for real. */
  private rest: { x: number; y: number; angle: number }[];

  /** `ceiling` is how far above the stage a thrown face may go: the top of the page. */
  constructor(
    private width: number,
    private height: number,
    private ceiling = 0,
  ) {
    this.size = faceSize(width, height);
    const columns = width < 600 ? 3 : 5;
    this.bodies = EMOTIONS.map((emotion) => {
      const i = FALL.indexOf(emotion);
      const row = Math.floor(i / columns);
      return {
        emotion,
        x: (width * ((i % columns) + 0.5)) / columns + (row % 2 ? this.size * 0.3 : 0),
        y: -this.size * (0.7 + row * 1.15 + (i % 3) * 0.18),
        angle: (((i * 37) % 50) - 25) / 80,
        vx: 0,
        vy: 0,
        spin: 0,
        target: null,
        touching: false,
        px: 0,
        py: 0,
        pangle: 0,
      };
    });
    this.rest = this.bodies.map(({ x, y, angle }) => ({ x, y, angle }));
  }

  /** True once nothing has moved for a moment (or after five seconds of trembling). */
  get asleep(): boolean {
    return this.calm > 0.4 || this.awake > 5;
  }

  wake(): void {
    this.calm = 0;
    this.awake = 0;
  }

  /** Keeps the pile's shape when the screen changes size. */
  resize(width: number, height: number, ceiling: number): void {
    const size = faceSize(width, height);
    for (const body of this.bodies) {
      body.x *= width / this.width;
      body.y = height - ((this.height - body.y) * size) / this.size;
    }
    Object.assign(this, { width, height, ceiling, size });
    this.wake();
  }

  /** A small jump, as an answer to being chosen. */
  hop(body: Body): void {
    body.vy = -this.size * 2.2;
    this.wake();
  }

  /** Lets the faces settle at once, without showing the fall. */
  settle(): void {
    for (let i = 0; i < 480 && !this.asleep; i++) this.step(1 / 60);
  }

  step(dt: number): void {
    const h = dt / SUBSTEPS;
    for (let i = 0; i < SUBSTEPS; i++) this.substep(h);
    // At rest when nobody has really gone anywhere for a while, whatever the tremble says.
    const still = this.bodies.every(
      (b, i) =>
        !b.target &&
        Math.hypot(b.x - this.rest[i].x, b.y - this.rest[i].y) < this.size * 0.012 &&
        Math.abs(b.angle - this.rest[i].angle) < 0.02,
    );
    this.calm = still ? this.calm + dt : 0;
    if (!still) this.rest = this.bodies.map(({ x, y, angle }) => ({ x, y, angle }));
    this.awake += dt;
  }

  private substep(h: number): void {
    const { bodies, size } = this;
    const gravity = this.height * 3.2 + 700;
    const thickness = 0.7 + Math.max(0, this.awake - 2) * 12;
    for (const b of bodies) {
      // They like to stand upright, so the faces stay readable.
      b.spin += (-b.angle * 240 - b.spin * (8 + thickness)) * h;
      if (b.target) {
        b.vx = (b.target.x - b.x) * 14;
        b.vy = (b.target.y - b.y) * 14;
      } else b.vy += gravity * h;
      const drag = 1 - thickness * h;
      b.vx *= drag;
      b.vy *= drag;
      b.touching = false;
      b.px = b.x;
      b.py = b.y;
      b.pangle = b.angle;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.angle += b.spin * h;
    }

    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) this.separate(bodies[i], bodies[j]);
    for (const b of bodies) this.contain(b);

    const fastest = size * 9;
    const cap = (v: number, max: number) => Math.max(-max, Math.min(max, v));
    for (const b of bodies) {
      b.vx = cap((b.x - b.px) / h, fastest);
      b.vy = cap((b.y - b.py) / h, fastest);
      b.spin = cap((b.angle - b.pangle) / h, 8);
      // Bleeds off the last tremble of a resting pile, but never holds a face up in the air.
      if (b.touching && Math.hypot(b.vx, b.vy) < size * 0.06) {
        b.vx *= 0.8;
        b.vy *= 0.8;
        b.spin *= 0.8;
      }
    }
  }

  /** The circles of a body where they are now. */
  private circles(b: Body): Circle[] {
    const unit = this.size / 96;
    const cos = Math.cos(b.angle) * unit;
    const sin = Math.sin(b.angle) * unit;
    return BODIES[b.emotion].map(([x, y, r]) => [
      b.x + x * cos - y * sin,
      b.y + x * sin + y * cos,
      r * unit,
    ]);
  }

  /** Pushes two bodies apart at their deepest overlap. */
  private separate(a: Body, b: Body): void {
    if (Math.hypot(a.x - b.x, a.y - b.y) > this.size * 1.1) return;
    let deepest = 0;
    let contact: [number, number, number, number] | null = null;
    for (const [ax, ay, ar] of this.circles(a))
      for (const [bx, by, br] of this.circles(b)) {
        const dx = bx - ax;
        const dy = by - ay;
        const distance = Math.hypot(dx, dy) || 1;
        const overlap = ar + br - distance;
        if (overlap <= deepest) continue;
        deepest = overlap;
        const nx = dx / distance;
        const ny = dy / distance;
        contact = [nx, ny, ax + nx * (ar - overlap / 2), ay + ny * (ar - overlap / 2)];
      }
    if (contact) this.push(a, b, deepest, ...contact);
  }

  /** Floor, walls and, for faces thrown upwards, the top of the page. */
  private contain(b: Body): void {
    for (const [x, y, r] of this.circles(b)) {
      if (y + r > this.height) this.push(b, null, y + r - this.height, 0, 1, x, this.height);
      if (x - r < 0) this.push(b, null, r - x, -1, 0, 0, y);
      if (x + r > this.width) this.push(b, null, x + r - this.width, 1, 0, this.width, y);
      const over = -this.ceiling - (y - r);
      if (over > 0 && b.y < b.py) this.push(b, null, over, 0, -1, x, -this.ceiling);
    }
  }

  /**
   * Resolves one contact at (cx, cy) with normal (nx, ny) from `a` to `b` (or to a wall), sharing
   * the move between both bodies and turning them, then holds back the sliding (friction).
   */
  private push(
    a: Body,
    b: Body | null,
    depth: number,
    nx: number,
    ny: number,
    cx: number,
    cy: number,
  ): void {
    const inertia = 0.42 * (this.size * 0.42) ** 2;
    const lever = (body: Body, x: number, y: number) => (cx - body.x) * y - (cy - body.y) * x;
    const weight = (body: Body | null, x: number, y: number) =>
      body ? 1 + lever(body, x, y) ** 2 / inertia : 0;
    const move = (body: Body, x: number, y: number) => {
      const turn = lever(body, x, y) / inertia;
      body.x += x;
      body.y += y;
      body.angle += turn;
    };
    const slid = (body: Body | null, x: number, y: number) =>
      body
        ? (body.x - body.px - (body.angle - body.pangle) * (cy - body.y)) * x +
          (body.y - body.py + (body.angle - body.pangle) * (cx - body.x)) * y
        : 0;

    const force = depth / (weight(a, nx, ny) + weight(b, nx, ny));
    move(a, -nx * force, -ny * force);
    if (b) move(b, nx * force, ny * force);
    a.touching = true;
    if (b) b.touching = true;

    const [tx, ty] = [-ny, nx];
    const sliding = (slid(b, tx, ty) - slid(a, tx, ty)) / (weight(a, tx, ty) + weight(b, tx, ty));
    const grip = Math.max(-FRICTION * force, Math.min(FRICTION * force, sliding));
    move(a, tx * grip, ty * grip);
    if (b) move(b, -tx * grip, -ty * grip);
  }
}
