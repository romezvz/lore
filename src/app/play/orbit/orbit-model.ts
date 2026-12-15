/**
 * Orbit physics, independent of the canvas so it can be tested. Coordinates are CSS pixels;
 * `step` advances by `dt` seconds. Particles circle the centre on four rings; while the pull is
 * active (pointer, touch or keyboard) they are drawn towards it on springs and the whole system
 * leans gently that way; when it ends they ease back onto their paths.
 */

export interface Particle {
  ring: number;
  angle: number;
  /** Radians per second; the sign gives the direction. */
  speed: number;
  size: number;
  alpha: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
}

/** Ring radii as a fraction of the stage's shorter side (Stitch: 58, 96, 128, 152 of 342). */
export const RINGS = [0.17, 0.28, 0.374, 0.444] as const;

const SEED: readonly Omit<Particle, 'ox' | 'oy' | 'vx' | 'vy'>[] = [
  { ring: 0, angle: 0.4, speed: 0.48, size: 7, alpha: 0.9 },
  { ring: 0, angle: 3.6, speed: 0.48, size: 3.5, alpha: 0.4 },
  { ring: 1, angle: 2.1, speed: -0.36, size: 5.5, alpha: 0.65 },
  { ring: 1, angle: 5.2, speed: -0.36, size: 4, alpha: 0.5 },
  { ring: 2, angle: 3.8, speed: 0.27, size: 8, alpha: 0.85 },
  { ring: 2, angle: 0.8, speed: 0.27, size: 4, alpha: 0.4 },
  { ring: 3, angle: 5.1, speed: -0.21, size: 5, alpha: 0.55 },
  { ring: 3, angle: 2.9, speed: -0.21, size: 3.5, alpha: 0.35 },
  { ring: 3, angle: 1.2, speed: -0.21, size: 6, alpha: 0.7 },
];

export function createParticles(): Particle[] {
  return SEED.map((seed) => ({ ...seed, ox: 0, oy: 0, vx: 0, vy: 0 }));
}

export interface Pull {
  x: number;
  y: number;
  active: boolean;
}

export class OrbitModel {
  particles = createParticles();
  /** 0–1, eases towards 1 while the pull is active. */
  field = 0;
  /** Centre offset towards the pull ("shift the paths"). */
  shiftX = 0;
  shiftY = 0;

  constructor(
    public width: number,
    public height: number,
  ) {}

  get cx(): number {
    return this.width / 2 + this.shiftX;
  }
  get cy(): number {
    return this.height / 2 + this.shiftY;
  }
  get unit(): number {
    return Math.min(this.width, this.height);
  }
  /** Size multiplier for dots and strokes (1 on the 342 px mobile stage). */
  get scale(): number {
    return Math.min(1.5, Math.max(1, this.unit / 342));
  }

  reset(): void {
    this.particles = createParticles();
    this.field = 0;
    this.shiftX = 0;
    this.shiftY = 0;
  }

  /** Base (unpulled) position of a particle. */
  base(particle: Particle): { x: number; y: number } {
    const radius = RINGS[particle.ring] * this.unit;
    return {
      x: this.cx + Math.cos(particle.angle) * radius,
      y: this.cy + Math.sin(particle.angle) * radius,
    };
  }

  /**
   * Advances the simulation in fixed 1/60 s sub-steps, so it behaves the same at 60 or 120 Hz.
   * `orbiting` is false with reduced motion: particles then stay put unless the user moves them.
   * Returns true while anything is still moving.
   */
  step(dt: number, pull: Pull, orbiting: boolean): boolean {
    const steps = Math.max(1, Math.min(4, Math.round(dt * 60)));
    let moving = false;
    for (let i = 0; i < steps; i++) moving = this.tick(pull, orbiting);
    return orbiting || pull.active || moving || this.field > 0.01;
  }

  private tick(pull: Pull, orbiting: boolean): boolean {
    this.field += ((pull.active ? 1 : 0) - this.field) * 0.1;

    const targetX = pull.active ? (pull.x - this.width / 2) * 0.12 : 0;
    const targetY = pull.active ? (pull.y - this.height / 2) * 0.12 : 0;
    this.shiftX += (targetX - this.shiftX) * 0.06;
    this.shiftY += (targetY - this.shiftY) * 0.06;

    const reach = this.unit * 0.7;
    let moving = Math.abs(this.shiftX - targetX) + Math.abs(this.shiftY - targetY) > 0.05;
    for (const p of this.particles) {
      if (orbiting) p.angle += (p.speed * (1 + this.field * 0.6)) / 60;
      const base = this.base(p);
      if (pull.active) {
        const dx = pull.x - (base.x + p.ox);
        const dy = pull.y - (base.y + p.oy);
        const strength = Math.max(0, 1 - Math.hypot(dx, dy) / reach) * 0.14;
        p.vx = p.vx * 0.86 + dx * strength;
        p.vy = p.vy * 0.86 + dy * strength;
      } else {
        p.vx = p.vx * 0.88 - p.ox * 0.06;
        p.vy = p.vy * 0.88 - p.oy * 0.06;
      }
      p.ox += p.vx;
      p.oy += p.vy;
      if (Math.abs(p.ox) + Math.abs(p.oy) + Math.abs(p.vx) + Math.abs(p.vy) > 0.05) moving = true;
    }
    return moving;
  }
}
