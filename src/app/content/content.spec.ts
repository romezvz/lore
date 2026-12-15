import { EMOTIONS, REFLECT_CATEGORIES } from './emotions';
import { FEEL_QUESTIONS } from './feel-questions';
import { REFLECT_QUESTIONS } from './reflect-questions';
import { DICTIONARIES, LANGS } from './ui';

/** Every string value in a nested dictionary, with its path. */
function strings(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return [];
  if (Array.isArray(value)) return value.flatMap((item, i) => strings(item, `${path}[${i}]`));
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([key, item]) =>
      strings(item, path ? `${path}.${key}` : key),
    );
  return [];
}

describe('content', () => {
  it('has the same Feel questions, in number, for every emotion and language', () => {
    for (const emotion of EMOTIONS) {
      const count = FEEL_QUESTIONS.en[emotion].length;
      expect(count).toBeGreaterThanOrEqual(10);
      for (const lang of LANGS) expect(FEEL_QUESTIONS[lang][emotion].length).toBe(count);
    }
  });

  it('has the same Reflect questions, in number, for every category and language', () => {
    for (const category of REFLECT_CATEGORIES) {
      const count = REFLECT_QUESTIONS.en[category].length;
      expect(count).toBeGreaterThanOrEqual(12);
      for (const lang of LANGS) expect(REFLECT_QUESTIONS[lang][category].length).toBe(count);
    }
  });

  it('has no empty or duplicated questions, and every question is a question', () => {
    for (const lang of LANGS) {
      const all = [
        ...Object.values(FEEL_QUESTIONS[lang]).flat(),
        ...Object.values(REFLECT_QUESTIONS[lang]).flat(),
      ];
      expect(new Set(all).size).toBe(all.length);
      for (const question of all) {
        expect(question.trim()).toBe(question);
        expect(question.endsWith('?')).toBe(true);
        if (lang === 'es') expect(question).toContain('¿');
      }
    }
  });

  it('has every interface string in every language', () => {
    const english = new Map(strings(DICTIONARIES.en));
    for (const lang of LANGS) {
      const entries = strings(DICTIONARIES[lang]);
      expect(entries.map(([path]) => path).sort()).toEqual([...english.keys()].sort());
      for (const [path, text] of entries) expect(text.length, path).toBeGreaterThan(0);
    }
  });

  it('avoids clinical vocabulary', () => {
    const clinical = /\b(diagnos|disorder|therapy|symptom|trastorno|síntoma|terapia|diagnòstic)/i;
    for (const lang of LANGS) {
      const all = [
        ...Object.values(FEEL_QUESTIONS[lang]).flat(),
        ...Object.values(REFLECT_QUESTIONS[lang]).flat(),
        ...strings(DICTIONARIES[lang]).map(([, text]) => text),
      ];
      for (const text of all) expect(text).not.toMatch(clinical);
    }
  });
});
