import { FADE_SECONDS, FlowModel } from './flow-model';

describe('FlowModel', () => {
  it('fades lines away completely after they are drawn', () => {
    const model = new FlowModel();
    const stroke = model.begin(10, 10);
    for (let i = 1; i < 20; i++) {
      model.step(1 / 60, new Set([stroke]));
      model.extend(stroke, 10 + i * 5, 10);
    }
    expect(stroke.points.length).toBeGreaterThan(10);
    const drawing = new Set([stroke]);
    drawing.delete(stroke);
    expect(model.step(FADE_SECONDS / 2, drawing)).toBe(true);
    expect(model.alpha(stroke, stroke.points[0])).toBeLessThan(0.85);
    model.step(FADE_SECONDS, drawing);
    expect(model.empty).toBe(true);
  });

  it('keeps the pen point of a line still being drawn', () => {
    const model = new FlowModel();
    const stroke = model.begin(0, 0);
    model.step(FADE_SECONDS * 2, new Set([stroke]));
    expect(stroke.points.length).toBe(1);
    expect(model.empty).toBe(false);
  });

  it('ignores tiny movements and thins fast strokes', () => {
    const model = new FlowModel();
    const stroke = model.begin(0, 0);
    expect(model.extend(stroke, 1, 0)).toBe(false);
    model.now += 0.001;
    model.extend(stroke, 60, 0);
    expect(stroke.points[1].w).toBeLessThan(stroke.points[0].w);
  });

  it('clears everything', () => {
    const model = new FlowModel();
    model.addDemo(342, 480);
    model.begin(5, 5);
    model.clear();
    expect(model.empty).toBe(true);
  });
});
