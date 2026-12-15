import { SHAPES, centre, clampToStage, glide, initialStates, overlapping } from './balance-model';

const stage = { width: 342, height: 480, scale: 1 };

describe('balance model', () => {
  it('keeps shapes inside the stage', () => {
    const states = initialStates();
    states[0].x = 5000;
    states[0].y = -5000;
    clampToStage(SHAPES[0], states[0], stage);
    const c = centre(SHAPES[0], states[0], stage);
    expect(c.x).toBeLessThanOrEqual(stage.width);
    expect(c.y).toBeGreaterThanOrEqual(0);
  });

  it('glides to rest after a throw, and never moves held shapes', () => {
    const states = initialStates();
    states[1].vx = 20;
    states[2].vx = 20;
    let frames = 0;
    while (glide(SHAPES, states, stage, 1 / 60, new Set([2])) && frames < 1000) frames++;
    expect(frames).toBeLessThan(1000);
    expect(states[1].x).not.toBe(0);
    expect(states[2].x).toBe(0);
    const c = centre(SHAPES[1], states[1], stage);
    expect(c.x).toBeLessThanOrEqual(stage.width);
  });

  it('detects overlapping shapes', () => {
    const states = initialStates();
    // Move the large soft circle onto the solid circle.
    states[0].x = 74;
    states[0].y = 50;
    expect(overlapping(states, stage, 0)).toBe(true);
    expect(overlapping(states, stage, 1)).toBe(true);
    // And far away into a corner.
    states[0].x = -400;
    states[0].y = 400;
    clampToStage(SHAPES[0], states[0], stage);
    expect(overlapping(states, stage, 0)).toBe(false);
  });
});
