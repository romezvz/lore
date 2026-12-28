import { TestBed } from '@angular/core/testing';
import { EMOTIONS } from '../content/emotions';
import { JOURNEY } from '../content/journey';
import { Face } from '../ui/face';
import { DRAWINGS } from './face-shapes';
import { Journey, Step, conclude, dayPart, join } from './journey';

const es = JOURNEY.es;

/** Every step from the first to the last, as the buttons go through them. */
function walk(journey: Journey): Step[] {
  const steps: Step[] = ['arrive'];
  while (steps[steps.length - 1] !== 'bye' && steps.length < 20)
    steps.push(journey.following(steps[steps.length - 1]));
  return steps;
}

describe('journey', () => {
  it('takes a hard day through letting go, skipping what has nothing to show', () => {
    const journey = new Journey();
    journey.toggleFace('happy');
    journey.toggleFace('overwhelmed');
    expect(journey.lead()).toBe('overwhelmed');
    expect(walk(journey)).toEqual(['arrive', 'from', 'weigh', 'enough', 'now', 'end', 'bye']);
    journey.addLoad('Un plazo', false);
    expect(walk(journey)).toContain('sort');
    expect(journey.before('enough')).toBe('sort');
    expect(journey.before('bye')).toBe('end');
  });

  it('takes a good day through keeping a moment, and calm has nowhere to go', () => {
    const journey = new Journey();
    journey.toggleFace('happy');
    expect(walk(journey)).toEqual(['arrive', 'from', 'moment', 'share', 'now', 'end', 'bye']);
    journey.moment.set({ text: 'La cena', option: null });
    expect(walk(journey)).toContain('keep');
    journey.toggleFace('happy');
    journey.toggleFace('calm');
    expect(walk(journey)).not.toContain('now');
  });

  it('goes back to the start without a face, whatever the address says', () => {
    const journey = new Journey();
    expect(journey.allows('sort')).toBe(false);
    expect(journey.allows('bye')).toBe(false);
    expect(journey.allows('arrive')).toBe(true);
  });

  it('keeps up to three faces and five weights, and only one thing for tomorrow', () => {
    const journey = new Journey();
    for (const face of ['sad', 'angry', 'tired', 'stressed'] as const) journey.toggleFace(face);
    expect(journey.faces()).toEqual(['angry', 'tired', 'stressed']);
    for (let i = 0; i < 7; i++) journey.addLoad(`Cosa ${i}`, true);
    expect(journey.loads()).toHaveLength(5);
    const [a, b] = journey.loads();
    journey.decide(a.id, 'kept');
    journey.decide(b.id, 'kept');
    expect(journey.kept()?.id).toBe(b.id);
    expect(journey.pending().map((load) => load.id)).toContain(a.id);
  });

  it('forgets the answers when the kind of day changes, not when a face is added', () => {
    const journey = new Journey();
    journey.toggleFace('sad');
    journey.addLoad('Marta', true);
    journey.toggleFace('tired');
    expect(journey.loads()).toHaveLength(1);
    journey.toggleFace('sad');
    journey.toggleFace('tired');
    expect(journey.loads()).toHaveLength(0);
  });

  it('concludes a hard day with what was let go and what is left for tomorrow', () => {
    const journey = new Journey();
    journey.toggleFace('overwhelmed');
    journey.toggleFace('tired');
    journey.source.set(0);
    journey.addLoad('Un plazo', false);
    journey.addLoad('No llegar a todo', false);
    journey.addLoad('Marta', true);
    journey.addLoad('Llamar a Iker', true);
    const [a, b, c, d] = journey.loads();
    for (const load of [a, b, c]) journey.decide(load.id, 'out');
    journey.decide(d.id, 'kept');
    journey.after.set(60);
    const { title, close, rows } = conclude(journey, es, 'es');
    expect(title).toBe('De cuatro cosas que pesaban, solo una es para mañana.');
    expect(close).toBe(es.feelings.overwhelmed.close);
    expect(rows.map((row) => row.text)).toEqual([
      'Con agobio y cansancio, por el trabajo.',
      'Un plazo, no llegar a todo y Marta.',
      'Llamar a Iker. Solo eso.',
      'Con un poco menos encima.',
    ]);
  });

  it('concludes a good day with the moment and who to tell', () => {
    const journey = new Journey();
    journey.toggleFace('happy');
    journey.moment.set({ text: 'La cena', option: null });
    journey.share.set({ text: 'Lucía', option: null });
    const { title, rows } = conclude(journey, es, 'es');
    expect(title).toBe('Hoy te quedas con esto: «La cena».');
    expect(rows[1].text).toBe('Cuéntaselo a Lucía.');
  });

  it('has a conclusion for whoever skips everything, with every face and in every language', () => {
    for (const lang of ['es', 'en', 'ca'] as const)
      for (const face of EMOTIONS) {
        const journey = new Journey();
        journey.toggleFace(face);
        const { title, close, rows } = conclude(journey, JOURNEY[lang], lang);
        for (const text of [title, close, ...rows.map((row) => row.text)]) {
          expect(text.length).toBeGreaterThan(3);
          expect(text).not.toMatch(/[{}]|undefined|\.\./);
        }
      }
  });

  it('joins words as each language does, and greets by the hour', () => {
    expect(join(['calma', 'inquietud'], 'y', 'es')).toBe('calma e inquietud');
    expect(join(['agua', 'hielo'], 'y', 'es')).toBe('agua y hielo');
    expect(join(['a', 'b', 'inquietud'], 'i', 'ca')).toBe('a, b i inquietud');
    expect([4, 5, 13, 20].map(dayPart)).toEqual(['night', 'morning', 'afternoon', 'night']);
  });

  it('draws the same faces as the rest of the app', async () => {
    const flat = (d: string | null | undefined) => (d ?? '').replace(/\s+/g, '');
    for (const emotion of ['happy', 'sad', 'anxious', 'stressed', 'angry'] as const) {
      const fixture = TestBed.createComponent(Face);
      fixture.componentRef.setInput('emotion', emotion);
      await fixture.whenStable();
      const body = (fixture.nativeElement as HTMLElement).querySelector('path[fill]');
      expect(flat(body?.getAttribute('d')), emotion).toBe(flat(DRAWINGS[emotion].body));
    }
  });
});
