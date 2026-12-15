import { OrbitModel } from './orbit-model';

const run = (
  model: OrbitModel,
  seconds: number,
  pull: { x: number; y: number; active: boolean },
  orbiting = true,
) => {
  for (let t = 0; t < seconds; t += 1 / 60) model.step(1 / 60, pull, orbiting);
};

describe('OrbitModel', () => {
  it('orbits on its own and stands still with reduced motion', () => {
    const model = new OrbitModel(342, 480);
    const start = model.particles.map((p) => p.angle);
    run(model, 1, { x: 0, y: 0, active: false }, false);
    expect(model.particles.map((p) => p.angle)).toEqual(start);
    run(model, 1, { x: 0, y: 0, active: false }, true);
    expect(model.particles[0].angle).not.toBe(start[0]);
  });

  it('pulls particles towards the pointer and lets them settle back', () => {
    const model = new OrbitModel(342, 480);
    const pull = { x: 300, y: 100, active: true };
    const distance = () => {
      const p = model.particles[0];
      const base = model.base(p);
      return Math.hypot(base.x + p.ox - pull.x, base.y + p.oy - pull.y);
    };
    const before = distance();
    run(model, 1, pull, false);
    expect(distance()).toBeLessThan(before);
    expect(model.field).toBeGreaterThan(0.9);

    pull.active = false;
    run(model, 5, pull, false);
    const offset = model.particles.reduce((sum, p) => sum + Math.abs(p.ox) + Math.abs(p.oy), 0);
    expect(offset).toBeLessThan(0.5);
    expect(model.step(1 / 60, pull, false)).toBe(false);
  });

  it('is stable at low frame rates', () => {
    const model = new OrbitModel(342, 480);
    for (let i = 0; i < 100; i++) model.step(1 / 20, { x: 10, y: 10, active: true }, true);
    for (const p of model.particles)
      expect(Number.isFinite(p.ox) && Math.abs(p.ox) < 1000).toBe(true);
  });

  it('resets to the initial composition', () => {
    const model = new OrbitModel(342, 480);
    run(model, 1, { x: 50, y: 50, active: true });
    model.reset();
    expect(model.particles.every((p) => p.ox === 0 && p.oy === 0)).toBe(true);
    expect(model.field).toBe(0);
  });
});
