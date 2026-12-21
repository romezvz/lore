import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { EMOTIONS, Emotion } from '../content/emotions';
import { FEEL_QUESTIONS } from '../content/feel-questions';
import { Deck } from '../core/deck';
import { LanguageService } from '../core/language.service';
import { HOME_PATH } from '../core/navigation';
import { Face } from '../ui/face';
import { Icon } from '../ui/icon';
import { PageHeader } from '../ui/page-header';

/**
 * Feel (Stitch feel_emotion_selection_* and feel_selected_emotion_*). Nine faces of equal weight;
 * choosing one shows a contextual question, another question on request (random, never the same
 * twice in a row), and a way back to all emotions or Home.
 *
 * Privacy: the chosen emotion lives in memory only. It is not in the URL (so it never lands in the
 * browser history) and nothing is written to storage.
 */
@Component({
  selector: 'app-feel-page',
  imports: [RouterLink, Face, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page' },
  template: `
    @let t = i18n.t();
    @if (selected(); as emotion) {
      <header class="flex min-h-11 items-center justify-between gap-4">
        <button
          type="button"
          (click)="clear()"
          class="focus-ring -ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-label-md text-muted transition-colors duration-state-change hover:text-on-surface"
        >
          <app-icon name="back" class="size-[18px]" />
          <span>{{ t.feel.allEmotions }}</span>
        </button>
        <a
          [routerLink]="homePath"
          [attr.aria-label]="t.common.home"
          class="icon-btn text-muted hover:bg-surface-secondary hover:text-on-surface"
        >
          <app-icon name="close" class="size-5" />
        </a>
      </header>

      <section
        class="mx-auto flex w-full max-w-[560px] flex-1 animate-surface-enter flex-col items-center justify-center gap-8 py-6 text-center"
        style="--cutout: var(--color-background)"
      >
        <app-face
          #detail
          [emotion]="emotion"
          class="size-40 cursor-pointer lg:size-44"
          (click)="detail.react()"
        />
        <div class="flex max-w-[310px] flex-col gap-2 md:max-w-[480px] lg:max-w-none">
          <span class="eyebrow text-muted">{{ t.feel.emotions[emotion] }}</span>
          <div aria-live="polite" aria-atomic="true">
            @for (text of [question()]; track text) {
              <h1
                #question
                tabindex="-1"
                class="animate-surface-enter font-display text-headline-lg outline-none lg:text-display-lg"
              >
                {{ text }}
              </h1>
            }
          </div>
        </div>
        <div class="flex flex-col items-center gap-2 pt-2">
          <button type="button" class="btn-primary" (click)="another()">
            {{ t.common.anotherQuestion }}
          </button>
          <button type="button" class="btn-quiet" (click)="clear()">
            {{ t.feel.chooseAnother }}
          </button>
        </div>
      </section>
    } @else {
      <app-page-header [back]="homePath" [backLabel]="t.common.home">
        <span class="eyebrow text-muted">{{ t.names.feel }}</span>
      </app-page-header>

      <section
        class="mx-auto flex w-full max-w-[560px] flex-1 animate-surface-enter flex-col gap-6 pt-6 md:gap-8 md:pt-8 lg:justify-center lg:gap-[clamp(32px,5.4dvh,56px)]"
      >
        <div class="flex flex-col gap-1 lg:text-center">
          <h1
            #title
            tabindex="-1"
            class="font-display text-display-lg-mobile outline-none lg:text-display-lg"
          >
            {{ t.feel.title }}
          </h1>
          <p class="text-body-md text-muted lg:text-body-lg">{{ t.feel.subtitle }}</p>
        </div>
        <ul class="grid flex-1 content-center lg:flex-none grid-cols-3 gap-2 md:gap-4">
          @for (emotion of emotions; track emotion) {
            <li>
              <button
                type="button"
                class="tile focus-ring flex min-h-[112px] w-full flex-col items-center justify-center gap-1 rounded-lg border border-border bg-surface px-1 py-2 transition duration-state-change ease-state-change hover:bg-surface-secondary active:scale-[0.97] md:min-h-[128px]"
                [attr.data-emotion]="emotion"
                (pointerenter)="face.react()"
                (click)="select(emotion)"
              >
                <app-face #face [emotion]="emotion" class="size-14" />
                <span class="text-label-sm text-on-surface md:text-label-md">{{
                  t.feel.emotions[emotion]
                }}</span>
              </button>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    .tile:hover {
      --cutout: var(--color-surface-secondary);
    }
  `,
})
export class FeelPage {
  protected readonly i18n = inject(LanguageService);
  protected readonly homePath = HOME_PATH;
  protected readonly emotions = EMOTIONS;

  protected readonly selected = signal<Emotion | null>(null);
  private readonly index = signal(0);
  private deck?: Deck;

  /** Index-based, so the question on screen changes language in place. */
  protected readonly question = computed(() => {
    const emotion = this.selected();
    return emotion ? FEEL_QUESTIONS[this.i18n.lang()][emotion][this.index()] : '';
  });

  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly questionHeading = viewChild<ElementRef<HTMLElement>>('question');

  protected select(emotion: Emotion): void {
    this.deck = new Deck(FEEL_QUESTIONS.en[emotion].length);
    this.index.set(this.deck.next());
    this.selected.set(emotion);
    this.focusAfterRender(() => this.questionHeading()?.nativeElement);
  }

  protected another(): void {
    if (!this.deck) return;
    this.index.set(this.deck.next(this.index()));
  }

  /** Back to the grid, with focus on the emotion that was open. */
  protected clear(): void {
    const previous = this.selected();
    this.selected.set(null);
    this.deck = undefined;
    this.focusAfterRender(() =>
      this.host.nativeElement.querySelector<HTMLElement>(`[data-emotion="${previous}"]`),
    );
  }

  private focusAfterRender(target: () => HTMLElement | null | undefined): void {
    afterNextRender(() => target()?.focus({ preventScroll: false }), { injector: this.injector });
  }
}
