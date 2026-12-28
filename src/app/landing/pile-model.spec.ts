import { Pile, faceSize } from './pile-model';

const STAGES = [
  [320, 200],
  [390, 330],
  [768, 520],
  [1440, 480],
  [1920, 560],
] as const;

describe('Pile', () => {
  it.each(STAGES)('settles inside a %i × %i stage, upright enough to read', (width, height) => {
    const pile = new Pile(width, height);
    pile.settle();
    expect(pile.asleep).toBe(true);
    for (const body of pile.bodies) {
      expect(body.x).toBeGreaterThan(pile.size * 0.3);
      expect(body.x).toBeLessThan(width - pile.size * 0.3);
      expect(body.y).toBeLessThan(height - pile.size * 0.2);
      expect(Math.abs(body.angle)).toBeLessThan(0.45);
    }
  });

  it('does not let the faces sink into each other', () => {
    const pile = new Pile(390, 330);
    pile.settle();
    pile.bodies.forEach((a, i) =>
      pile.bodies
        .slice(i + 1)
        .forEach((b) =>
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(faceSize(390, 330) * 0.5),
        ),
    );
  });

  it('follows the pointer and falls back when let go', () => {
    const pile = new Pile(1440, 480, 400);
    pile.settle();
    const body = pile.bodies[4];
    body.target = { x: 700, y: -100 };
    for (let i = 0; i < 90; i++) pile.step(1 / 60);
    expect(Math.hypot(body.x - 700, body.y + 100)).toBeLessThan(5);
    body.target = null;
    pile.settle();
    expect(body.y).toBeGreaterThan(0);
  });

  it('drops at once a face let go while still in the air', () => {
    const pile = new Pile(1440, 480, 400);
    pile.settle();
    const body = pile.bodies[1];
    Object.assign(body, { y: -200, vx: 0, vy: 0 });
    pile.wake();
    for (let i = 0; i < 40; i++) pile.step(1 / 60);
    expect(body.y).toBeGreaterThan(0);
  });

  it('never lets a thrown face leave the page', () => {
    const pile = new Pile(1440, 480, 300);
    pile.settle();
    const body = pile.bodies[0];
    body.vy = -9000;
    pile.wake();
    let top = 0;
    for (let i = 0; i < 120; i++) {
      pile.step(1 / 60);
      top = Math.min(top, body.y);
    }
    expect(top).toBeGreaterThan(-300);
  });

  it('keeps the faces on stage when it changes size', () => {
    const pile = new Pile(1440, 480);
    pile.settle();
    pile.resize(390, 330, 0);
    expect(pile.asleep).toBe(false);
    pile.settle();
    for (const body of pile.bodies) {
      expect(body.x).toBeGreaterThan(0);
      expect(body.x).toBeLessThan(390);
      expect(body.y).toBeLessThan(330);
    }
  });
});
