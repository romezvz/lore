import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { REFLECT_CATEGORIES, ReflectCategory } from '../content/emotions';
import { REFLECT_QUESTIONS } from '../content/reflect-questions';
import { Deck } from '../core/deck';
import { LanguageService } from '../core/language.service';
import { HOME_PATH } from '../core/navigation';
import { Art } from '../ui/art';
import { ChoiceMenu, ChoiceOption } from '../ui/choice-menu';
import { Icon } from '../ui/icon';
import { PageHeader } from '../ui/page-header';

/**
 * Reflect (Stitch reflect_*, state_reflect_selector_open, state_reflect_question_changed): one
 * question at a time from five categories, chosen with the compact selector approved in
 * Stitch, in the header where Play has its tools.
 * Questions come in random order and never repeat back to back. No writing, no history: nothing
 * is stored, and leaving is always one tap.
 */
@Component({
  selector: 'app-reflect-page',
  imports: [Art, ChoiceMenu, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page' },
  template: `
    @let t = i18n.t();
    <app-page-header [back]="homePath" [backLabel]="t.common.home">
      <div class="flex min-w-0">
        <button
          #trigger
          type="button"
          aria-haspopup="menu"
          [attr.aria-expanded]="menu.isOpen()"
          [attr.aria-label]="t.reflect.category + ': ' + t.reflect.categories[category()]"
          (click)="menu.open(trigger)"
          class="focus-ring inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border bg-surface px-4 py-1 text-label-md text-on-surface transition-colors duration-state-change hover:bg-surface-secondary lg:px-6"
          [class]="menu.isOpen() ? 'border-primary bg-surface-secondary' : 'border-border'"
        >
          <span>{{ t.reflect.categories[category()] }}</span>
          <app-icon name="expand" class="size-[18px] text-muted" />
        </button>
        <app-choice-menu
          #menu
          [label]="t.reflect.chooseCategory"
          [options]="options()"
          [value]="category()"
          (choose)="setCategory($event)"
        />
      </div>
    </app-page-header>

    <section
      class="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center justify-center gap-8 py-4 text-center lg:gap-12 lg:py-6"
    >
      @for (key of [category()]; track key) {
        <app-art
          [name]="key"
          class="h-36 w-64 animate-surface-enter text-primary lg:h-40 lg:w-72"
        />
      }
      <div aria-live="polite" aria-atomic="true" class="w-full">
        @for (text of [question()]; track text) {
          <h1
            class="mx-auto max-w-[320px] animate-surface-enter font-display text-headline-lg md:max-w-[480px] lg:max-w-[560px] lg:text-display-lg"
          >
            {{ text }}
          </h1>
        }
      </div>
      <button type="button" class="btn-primary" (click)="another()">
        {{ t.common.anotherQuestion }}
      </button>
    </section>
  `,
})
export class ReflectPage {
  protected readonly i18n = inject(LanguageService);
  protected readonly homePath = HOME_PATH;

  protected readonly category = signal<ReflectCategory>('today');
  private readonly index = signal(0);
  private deck = this.newDeck('today');

  protected readonly options = computed<ChoiceOption<ReflectCategory>[]>(() =>
    REFLECT_CATEGORIES.map((value) => ({
      value,
      label: this.i18n.t().reflect.categories[value],
    })),
  );

  /** Index-based, so the question on screen changes language in place. */
  protected readonly question = computed(
    () => REFLECT_QUESTIONS[this.i18n.lang()][this.category()][this.index()],
  );

  constructor() {
    this.index.set(this.deck.next());
  }

  protected setCategory(category: ReflectCategory): void {
    this.category.set(category);
    this.deck = this.newDeck(category);
    this.index.set(this.deck.next());
  }

  protected another(): void {
    this.index.set(this.deck.next(this.index()));
  }

  private newDeck(category: ReflectCategory): Deck {
    return new Deck(REFLECT_QUESTIONS.en[category].length);
  }
}
