import { computed, signal } from '@angular/core';
import { Emotion } from '../content/emotions';
import { JourneyCopy, Source, fill } from '../content/journey';
import { Lang } from '../content/ui';

export type Step =
  | 'arrive'
  | 'from'
  | 'weigh'
  | 'sort'
  | 'enough'
  | 'moment'
  | 'keep'
  | 'share'
  | 'now'
  | 'end'
  | 'bye';

const HARD_PATH: readonly Step[] = ['arrive', 'from', 'weigh', 'sort', 'enough', 'now', 'end'];
const GOOD_PATH: readonly Step[] = ['arrive', 'from', 'moment', 'keep', 'share', 'now', 'end'];
const GOOD: readonly Emotion[] = ['happy', 'calm', 'neutral'];

export const MAX_FACES = 3;
export const MAX_LOADS = 5;

export type Fate = 'out' | 'kept';

/** Something that weighs. */
export interface Load {
  id: number;
  text: string;
  /** Written by the person: never changed, not even its capitals. */
  own: boolean;
  fate: Fate | null;
}

/** An answer in the person's words, or one of the options (by position). */
export interface Answer {
  text: string;
  option: number | null;
}

/**
 * The answers of one journey. They live here, in memory, and go away with the page: nothing is
 * stored, sent or put in the address.
 */
export class Journey {
  readonly faces = signal<readonly Emotion[]>([]);
  readonly source = signal<number | null>(null);
  readonly loads = signal<readonly Load[]>([]);
  readonly enough = signal<Answer | null>(null);
  readonly moment = signal<Answer | null>(null);
  readonly share = signal<Answer | null>(null);
  /** From 0 (as on arrival) to 100 (calm). */
  readonly after = signal(0);

  /** Any hard feeling makes it a hard day: that one is looked after first. */
  readonly hard = computed(() => this.faces().some((face) => !GOOD.includes(face)));
  readonly lead = computed<Emotion>(
    () => this.faces().find((face) => !GOOD.includes(face)) ?? this.faces()[0] ?? 'neutral',
  );
  /** Whoever arrives calm has nowhere to move the face to. */
  readonly path = computed<readonly Step[]>(() => {
    const path = this.hard() || !this.faces().length ? HARD_PATH : GOOD_PATH;
    return this.lead() === 'calm' ? path.filter((step) => step !== 'now') : path;
  });
  /** What still weighs. */
  readonly pending = computed(() => this.loads().filter((load) => !load.fate));
  readonly kept = computed(() => this.loads().find((load) => load.fate === 'kept') ?? null);
  readonly released = computed(() => this.loads().filter((load) => load.fate === 'out'));

  private nextId = 0;

  toggleFace(face: Emotion): void {
    const wasHard = this.hard();
    this.faces.update((faces) =>
      faces.includes(face)
        ? faces.filter((other) => other !== face)
        : [...faces.slice(faces.length < MAX_FACES ? 0 : 1), face],
    );
    this.after.set(0);
    if (wasHard !== this.hard()) this.forget();
  }

  /** Forgets every answer but the faces: they belong to another path, or to another language. */
  forget(): void {
    this.source.set(null);
    this.loads.set([]);
    this.enough.set(null);
    this.moment.set(null);
    this.share.set(null);
  }

  restart(): void {
    this.faces.set([]);
    this.after.set(0);
    this.forget();
  }

  addLoad(text: string, own: boolean): void {
    if (this.loads().length >= MAX_LOADS) return;
    this.loads.update((loads) => [...loads, { id: this.nextId++, text, own, fate: null }]);
  }

  removeLoad(id: number): void {
    this.loads.update((loads) => loads.filter((load) => load.id !== id));
  }

  /** Only one thing can be kept for tomorrow: a new one sends the other back. */
  decide(id: number, fate: Fate | null): void {
    this.loads.update((loads) =>
      loads.map((load) => {
        if (load.id === id) return { ...load, fate };
        return fate === 'kept' && load.fate === 'kept' ? { ...load, fate: null } : load;
      }),
    );
  }

  /** Whether a step has something to show with these answers. */
  allows(step: Step): boolean {
    if (step === 'arrive') return true;
    if (!this.faces().length) return false;
    if (step === 'bye') return true;
    if (!this.path().includes(step)) return false;
    if (step === 'sort') return this.loads().length > 0;
    if (step === 'keep') return this.moment() !== null;
    return true;
  }

  following(step: Step): Step {
    const path = this.path();
    return path.slice(path.indexOf(step) + 1).find((next) => this.allows(next)) ?? 'bye';
  }

  before(step: Step): Step {
    const path = this.path();
    const index = step === 'bye' ? path.length : path.indexOf(step);
    return (
      path
        .slice(0, Math.max(0, index))
        .reverse()
        .find((previous) => this.allows(previous)) ?? 'arrive'
    );
  }
}

export type DayPart = 'morning' | 'afternoon' | 'night';

export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 13) return 'morning';
  return hour >= 13 && hour < 20 ? 'afternoon' : 'night';
}

/** "a, b and c". Spanish says "e" instead of "y" before an i sound. */
export function join(items: readonly string[], and: string, lang: Lang): string {
  if (items.length < 2) return items[0] ?? '';
  const last = items[items.length - 1];
  const word = lang === 'es' && /^h?i(?!e)/i.test(last) ? 'e' : and;
  return `${items.slice(0, -1).join(', ')} ${word} ${last}`;
}

/** The slider in words: as before, a little lighter, calm. */
export const level = (after: number): 0 | 1 | 2 => (after < 20 ? 0 : after < 70 ? 1 : 2);

export const sourceOf = (journey: Journey, copy: JourneyCopy): Source | null => {
  const index = journey.source();
  return index === null ? null : copy[journey.hard() ? 'hard' : 'good'][index];
};

export interface Conclusion {
  title: string;
  /** What LORE leaves the person with. */
  close: string;
  rows: { label: string; text: string }[];
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
/** A full stop, unless the person already closed the sentence. */
const sentence = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`);

/** The outcome of the journey, made only of what the person said. */
export function conclude(journey: Journey, copy: JourneyCopy, lang: Lang): Conclusion {
  const { end } = copy;
  const rows: Conclusion['rows'] = [];
  const faces = journey.faces();
  const feelings = join(
    faces.map((face) => copy.feelings[face].with),
    copy.and,
    lang,
  );
  const source = sourceOf(journey, copy);
  rows.push({
    label: end.arrived,
    text: fill(end.with, { x: source ? `${feelings}, ${source.phrase}` : feelings }),
  });
  const leaving = level(journey.after());
  let title: string;

  if (journey.hard()) {
    const total = journey.loads().length;
    const out = journey.released();
    const kept = journey.kept();
    const n = end.numbers[total];
    if (!total) title = end.stopped;
    else if (kept) title = total > 1 ? fill(end.oneOfMany, { n }) : end.onlyOne;
    else if (out.length === total) title = total === 1 ? end.oneOut : fill(end.allOut, { n });
    else title = end.canWait;

    if (out.length) {
      const texts = out.map((load, i) => (i && !load.own ? lowerFirst(load.text) : load.text));
      rows.push({ label: end.released, text: sentence(join(texts, copy.and, lang)) });
    }
    if (kept) rows.push({ label: end.tomorrow, text: fill(end.onlyThat, { x: kept.text }) });
    const enough = journey.enough();
    if (enough) rows.push({ label: end.enough, text: sentence(enough.text) });
    rows.push({ label: end.leaving, text: end.hard[leaving] });
  } else {
    const moment = journey.moment();
    if (moment) title = fill(end.moment, { x: moment.text });
    else title = faces.includes('happy') ? end.goodDay : end.quietDay;
    const share = journey.share();
    if (share)
      rows.push({
        label: end.tomorrow,
        text:
          share.option === null
            ? fill(copy.share.named, { x: share.text })
            : copy.share.closes[share.option],
      });
    if (journey.path().includes('now')) rows.push({ label: end.leaving, text: end.good[leaving] });
  }
  return { title, close: copy.feelings[journey.lead()].close, rows };
}
