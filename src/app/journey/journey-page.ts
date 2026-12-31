import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { EMOTIONS, Emotion } from '../content/emotions';
import { JOURNEY, fill } from '../content/journey';
import { animationLoop } from '../core/animation-loop';
import { LanguageService } from '../core/language.service';
import { Face } from '../ui/face';
import { Icon } from '../ui/icon';
import { Preferences } from '../ui/preferences';
import { SiteFooter } from '../ui/site-footer';
import { Wordmark } from '../ui/wordmark';
import {
  Fate,
  Journey,
  MAX_LOADS,
  Step,
  conclude,
  dayPart,
  join,
  level,
  sourceOf,
} from './journey';
import { JourneyFace } from './journey-face';
import { LoadPile } from './load-pile';
import { OwnWords } from './own-words';
import { savePicture, summaryImage } from './summary-image';

/** After an answer, long enough to see it chosen before the next question. */
const ADVANCE_MS = 420;
/** Seconds holding the face to keep the moment. */
const HOLD_S = 2.4;
/** Size the face is drawn at; it is scaled to its place on each step. */
const HERO_PX = 200;

/** Where a step is written in the browser's history, so Back goes one question back. */
interface HistoryState {
  loreStep?: Step;
}

/**
 * The guided journey (Jose, 2026-12-28): a look back at the day that ends somewhere. Choose how
 * you arrive, say where it comes from, then let go of what weighs (hard days) or keep a moment
 * (good ones), and leave with a conclusion made of your own answers.
 *
 * One face goes along the whole way: it flies out of the grid, gets squashed by what weighs and
 * calms down. Every step can be skipped and nothing is stored: answers live in `Journey`.
 */
@Component({
  selector: 'app-journey-page',
  imports: [Face, Icon, JourneyFace, LoadPile, OwnWords, Preferences, SiteFooter, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:popstate)': 'restore($event)' },
  templateUrl: './journey-page.html',
  styleUrl: './journey-page.css',
})
export class JourneyPage {
  protected readonly i18n = inject(LanguageService);
  protected readonly c = computed(() => JOURNEY[this.i18n.lang()]);
  protected readonly journey = new Journey();
  protected readonly step = signal<Step>('arrive');
  protected readonly emotions = EMOTIONS;
  protected readonly fill = fill;

  /** The moment was held long enough. */
  protected readonly held = signal(false);
  /** Zone under the weight being dragged. */
  protected readonly over = signal<Fate | null>(null);
  protected readonly saved = signal(false);
  protected readonly part = signal(dayPart(new Date().getHours()));

  protected readonly source = computed(() => sourceOf(this.journey, this.c()));
  protected readonly sources = computed(() => this.c()[this.journey.hard() ? 'hard' : 'good']);
  protected readonly feelings = computed(() =>
    join(
      this.journey.faces().map((face) => this.c().feelings[face].with),
      this.c().and,
      this.i18n.lang(),
    ),
  );
  protected readonly conclusion = computed(() =>
    conclude(this.journey, this.c(), this.i18n.lang()),
  );
  protected readonly dots = computed(() => {
    const path = this.journey.path();
    return { at: path.indexOf(this.step()), path };
  });

  /** Things that weigh to choose from: fewer as the pile grows, to make room for it. */
  protected readonly items = computed(() => {
    const loads = this.journey.loads();
    if (loads.length >= MAX_LOADS) return [];
    return [...new Set([...(this.source()?.items ?? []), ...this.c().weigh.any])]
      .filter((item) => !loads.some((load) => load.text === item))
      .slice(0, Math.max(1, 4 - loads.length));
  });
  /** A step with one answer: its options, its field and where the answer goes. */
  protected readonly single = computed(() => {
    const c = this.c();
    switch (this.step()) {
      case 'enough':
        return { options: c.enough.options, field: c.nav.ownWords, answer: this.journey.enough };
      case 'moment':
        return {
          options: (this.source() ?? c.good[c.good.length - 1]).items,
          field: c.nav.ownWords,
          answer: this.journey.moment,
        };
      case 'share':
        return { options: c.share.options, field: c.share.field, answer: this.journey.share };
      default:
        return null;
    }
  });

  /** The question, and what LORE says next to it: an answer to what the person has just told it. */
  protected readonly ask = computed<{ title: string; note: string }>(() => {
    const c = this.c();
    const j = this.journey;
    const feeling = c.feelings[j.lead()];
    const reply = this.source()?.reply;
    switch (this.step()) {
      case 'arrive':
        return {
          title: c.arrive.title,
          note: j.faces().length
            ? fill(c.arrive.chosen, { x: this.feelings() })
            : `${c.greeting[this.part()]} ${c.arrive.hint}`,
        };
      case 'from':
        return { title: feeling.from, note: feeling.reply };
      case 'weigh':
        return {
          title: c.weigh.titles[j.lead()] ?? '',
          note:
            j.loads().length >= MAX_LOADS
              ? c.weigh.full
              : [reply, c.weigh.hint].filter(Boolean).join(' '),
        };
      case 'sort': {
        const out = j.released().length;
        if (!j.pending().length)
          return { title: c.sort.title, note: out ? c.sort.clear : c.sort.onlyKept };
        return { title: c.sort.title, note: out ? c.sort.fewer : c.sort.hint };
      }
      case 'enough':
        return {
          title: c.enough.title,
          note: j.released().length ? c.enough.light : c.enough.plain,
        };
      case 'moment':
        return { title: c.moment.title, note: reply ?? c.moment.hint };
      case 'keep':
        return this.held()
          ? { title: c.keep.doneTitle, note: c.keep.doneHint }
          : { title: c.keep.title, note: c.keep.hint };
      case 'share':
        return { title: c.share.title, note: c.share.hint };
      case 'now':
        return { title: c.now.title, note: c.now.hint };
      case 'end':
        return { title: this.conclusion().title, note: this.conclusion().close };
      case 'bye':
        return {
          title: this.part() === 'night' ? c.bye.night : c.bye.day,
          note: this.saved() ? c.bye.onlyImage : c.bye.nothingKept,
        };
    }
  });

  /** Whether the step already has what it asked for: the button says "Continue", not "Skip". */
  protected readonly answered = computed(() => {
    const j = this.journey;
    switch (this.step()) {
      case 'from':
        return j.source() !== null;
      case 'weigh':
        return j.loads().length > 0;
      case 'sort':
        return j.pending().length < j.loads().length;
      case 'keep':
        return this.held();
      case 'now':
        return true;
      default:
        return (this.single()?.answer() ?? null) !== null;
    }
  });
  protected readonly nowWord = computed(
    () => this.c().now[this.journey.hard() ? 'hard' : 'good'][level(this.journey.after())],
  );

  /** How much the face is squashed: once per thing that still weighs. */
  protected readonly weight = computed(() =>
    this.step() === 'weigh' || this.step() === 'sort' ? this.journey.pending().length : 0,
  );
  /** The weights follow the top of the head down. */
  protected readonly sink = computed(
    () => this.weight() * 0.066 + (this.journey.lead() === 'tired' ? 0.24 : 0.09),
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly slot = viewChild<ElementRef<HTMLElement>>('slot');
  private readonly hero = viewChild.required<ElementRef<HTMLElement>>('hero');
  private readonly face = viewChild.required(JourneyFace);
  private readonly pile = viewChild(LoadPile);

  /** Where the face is taken from when it leaves the grid. */
  private launch: DOMRect | null = null;
  private advanceTimer = 0;
  private shown: Step = 'arrive';

  private holding = false;
  private grip = 0;
  private readonly hold = animationLoop((dt) => {
    if (this.step() !== 'keep' || this.held()) return false;
    this.grip = Math.min(1, Math.max(0, this.grip + (this.holding ? dt / HOLD_S : -dt / 1.2)));
    if (this.grip >= 1) this.keepMoment();
    this.host.style.setProperty('--grip', this.grip.toFixed(3));
    return !this.held() && (this.holding || this.grip > 0);
  });

  constructor() {
    // A reload starts again, but the browser still remembers the step it was on.
    history.replaceState({ ...history.state, loreStep: 'arrive' } satisfies HistoryState, '');
    const resize = new ResizeObserver(() => this.place());
    resize.observe(this.host);
    inject(DestroyRef).onDestroy(() => {
      resize.disconnect();
      clearTimeout(this.advanceTimer);
    });

    // Answers are words in one language: they do not survive a change.
    let lang = this.i18n.lang();
    effect(() => {
      const next = this.i18n.lang();
      if (next === lang) return;
      lang = next;
      untracked(() => this.journey.forget());
    });

    afterRenderEffect(() => {
      const step = this.step();
      this.journey.loads();
      this.ask();
      untracked(() => {
        if (step !== this.shown) this.arriveAt(step);
        this.place();
      });
    });
  }

  // ---------- Going from step to step ----------

  protected next(): void {
    this.goTo(this.journey.following(this.step()));
  }

  protected finish(): void {
    this.goTo('end');
  }

  protected back(): void {
    if ((history.state as HistoryState | null)?.loreStep === this.step()) history.back();
    else this.enter(this.journey.before(this.step()));
  }

  protected again(): void {
    this.journey.restart();
    this.goTo('arrive');
  }

  /** The browser's own Back and Forward. */
  protected restore(event: PopStateEvent): void {
    const step = (event.state as HistoryState | null)?.loreStep ?? 'arrive';
    this.enter(this.journey.allows(step) ? step : 'arrive');
  }

  private goTo(step: Step): void {
    history.pushState({ ...history.state, loreStep: step } satisfies HistoryState, '');
    this.enter(step);
  }

  private enter(step: Step): void {
    clearTimeout(this.advanceTimer);
    if (step === this.step()) return;
    if (this.step() === 'arrive') {
      const chosen = this.host.querySelector(`[data-emotion="${this.journey.lead()}"] svg`);
      this.launch = chosen?.getBoundingClientRect() ?? null;
    }
    this.holding = false;
    this.grip = 0;
    this.host.style.removeProperty('--grip');
    this.held.set(false);
    this.over.set(null);
    if (step === 'arrive' || step === 'end') this.part.set(dayPart(new Date().getHours()));
    if (step === 'arrive') this.saved.set(false);
    // Letting go is done again from the start when the pile is changed.
    if (step === 'weigh') this.journey.loads.update((l) => l.map((x) => ({ ...x, fate: null })));
    this.step.set(step);
  }

  private arriveAt(step: Step): void {
    this.shown = step;
    const lead = this.journey.lead();
    if (step === 'now' || step === 'end') this.showLeaving();
    else if (step === 'bye') this.face().show('calm');
    else if (step !== 'arrive') this.face().show(lead, this.launch !== null);
    this.heading()?.nativeElement.focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  /** Puts the face over the space the step leaves for it. */
  private place(): void {
    const hero = this.hero().nativeElement;
    const slot = this.slot()?.nativeElement;
    if (!slot) {
      hero.classList.remove('shown');
      return;
    }
    const origin = this.host.getBoundingClientRect();
    const put = (box: DOMRect) =>
      (hero.style.transform = `translate(${box.x - origin.x}px, ${box.y - origin.y}px) scale(${box.width / HERO_PX})`);
    if (this.launch || !hero.classList.contains('shown')) {
      hero.style.transition = 'none';
      put(this.launch ?? slot.getBoundingClientRect());
      hero.classList.add('shown');
      void hero.offsetWidth;
      hero.style.transition = '';
      this.launch = null;
    }
    put(slot.getBoundingClientRect());
  }

  private later(): void {
    clearTimeout(this.advanceTimer);
    this.advanceTimer = window.setTimeout(() => this.next(), ADVANCE_MS);
  }

  // ---------- Answers ----------

  protected chooseFace(emotion: Emotion, face: Face): void {
    this.journey.toggleFace(emotion);
    if (this.journey.faces().includes(emotion)) face.react();
  }

  protected chooseSource(index: number): void {
    // What weighs belongs to where it comes from, unless it was written by hand.
    if (index !== this.journey.source()) {
      this.journey.loads.update((loads) => loads.filter((load) => load.own));
      if (this.journey.moment()?.option != null) this.journey.moment.set(null);
    }
    this.journey.source.set(index);
    this.face().hop();
    this.later();
  }

  protected answer(text: string, option: number | null): void {
    this.single()?.answer.set({ text, option });
    this.face().hop();
    this.later();
  }

  protected send(fate: Fate): void {
    const pile = this.pile();
    const kept = this.journey.kept();
    // With one already kept and none chosen, the button gives it back.
    if (fate === 'kept' && kept && !pile?.hasChosen()) this.journey.decide(kept.id, null);
    else pile?.send(fate);
  }

  protected decide({ id, fate }: { id: number; fate: Fate }): void {
    this.journey.decide(id, fate);
    if (fate === 'out') this.face().hop();
  }

  protected moveFace(value: string): void {
    this.journey.after.set(Number(value));
    this.showLeaving();
  }

  private showLeaving(): void {
    this.face().blend(this.journey.lead(), 'calm', this.journey.after() / 100);
  }

  // ---------- Holding the face ----------

  protected holdStart(event: PointerEvent | KeyboardEvent): void {
    if (this.held()) return;
    if (event instanceof KeyboardEvent) {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (event.repeat) return;
    } else (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.holding = true;
    this.face().show('calm');
    this.hold.wake();
  }

  protected holdEnd(): void {
    if (!this.holding) return;
    this.holding = false;
    if (!this.held()) this.face().show(this.journey.lead());
  }

  /** Screen readers press without holding. */
  protected holdClick(event: MouseEvent): void {
    if (event.detail === 0 && !this.held() && this.grip === 0) this.keepMoment();
  }

  private keepMoment(): void {
    this.grip = 1;
    this.holding = false;
    this.host.style.setProperty('--grip', '1');
    this.face().show('calm');
    this.held.set(true);
    this.face().hop();
  }

  // ---------- Ending ----------

  protected async save(): Promise<void> {
    const blob = await summaryImage(this.conclusion(), this.face().current());
    if (!blob) return;
    savePicture(blob, this.c().end.file);
    this.saved.set(true);
  }
}
