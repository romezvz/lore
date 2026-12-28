import { EMOTIONS } from './emotions';
import { FEEL_QUESTIONS } from './feel-questions';
import { JOURNEY } from './journey';
import { DICTIONARIES, LANGS } from './ui';

/** Every string value in a nested dictionary, with its path. */
function strings(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, i) => strings(item, `${path}[${i}]`));
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([key, item]) =>
      strings(item, path ? `${path}.${key}` : key),
    );
  return [];
}

describe('content', () => {
  it('has the same questions, in number, for every emotion and language', () => {
    for (const emotion of EMOTIONS) {
      const count = FEEL_QUESTIONS.en[emotion].length;
      expect(count).toBeGreaterThanOrEqual(10);
      for (const lang of LANGS) expect(FEEL_QUESTIONS[lang][emotion].length).toBe(count);
    }
  });

  it('has no empty or duplicated questions, and every question is a question', () => {
    for (const lang of LANGS) {
      const all = Object.values(FEEL_QUESTIONS[lang]).flat();
      expect(new Set(all).size).toBe(all.length);
      for (const question of all) {
        expect(question.trim()).toBe(question);
        expect(question.endsWith('?')).toBe(true);
        if (lang === 'es') expect(question).toContain('¿');
      }
    }
  });

  it.each([
    ['interface', DICTIONARIES],
    ['journey', JOURNEY],
  ])('has every %s string in every language, with the same marks', (_, copy) => {
    const english = new Map(strings(copy.en));
    const marks = (text = '') => (text.match(/\{\w+\}/g) ?? []).sort().join();
    for (const lang of LANGS) {
      const entries = strings(copy[lang]);
      expect(entries.map(([path]) => path).sort()).toEqual([...english.keys()].sort());
      for (const [path, text] of entries) {
        expect(text.trim().length, path).toBeGreaterThan(0);
        expect(marks(text), path).toBe(marks(english.get(path)));
      }
    }
  });

  it('avoids clinical vocabulary', () => {
    const clinical = /\b(diagnos|disorder|therapy|symptom|trastorno|síntoma|terapia|diagnòstic)/i;
    for (const lang of LANGS) {
      const all = [
        ...Object.values(FEEL_QUESTIONS[lang]).flat(),
        ...strings([DICTIONARIES[lang], JOURNEY[lang]]).map(([, text]) => text),
      ];
      for (const text of all) expect(text).not.toMatch(clinical);
    }
  });
});
