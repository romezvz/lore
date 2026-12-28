import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

/** One line to answer in your own words. Always optional: the options next to it say it too. */
@Component({
  selector: 'app-own-words',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mx-auto block w-full max-w-[460px]' },
  template: `
    <form (submit)="send($event, field)">
      <input
        #field
        type="text"
        [value]="text()"
        (input)="text.set(field.value)"
        [attr.aria-label]="label()"
        [placeholder]="label()"
        maxlength="60"
        enterkeyhint="done"
        autocomplete="off"
      />
      <!-- Never disabled: a disabled button would also turn off Enter. -->
      <button type="submit" class="focus-ring" [class.empty]="!text().trim()">
        {{ action() }}
      </button>
    </form>
  `,
  styles: `
    form {
      display: flex;
      align-items: center;
      border-bottom: 1.5px solid var(--tone-1);
      transition: border-color 200ms;
    }
    form:focus-within {
      border-color: rgb(var(--color-primary));
    }
    input {
      @apply h-[50px] min-w-0 flex-1 border-0 bg-transparent p-0 font-display text-[18px] font-medium text-on-surface shadow-none outline-none placeholder:text-muted focus:ring-0;
    }
    button {
      @apply ml-2 min-h-11 min-w-11 rounded-full px-2 text-label-lg font-semibold transition-opacity;
    }
    .empty {
      @apply text-muted;
    }
  `,
})
export class OwnWords {
  readonly label = input.required<string>();
  readonly action = input.required<string>();
  readonly said = output<string>();

  protected readonly text = signal('');

  protected send(event: Event, field: HTMLInputElement): void {
    event.preventDefault();
    const text = this.text().trim().replace(/\s+/g, ' ');
    if (!text) return;
    // At once, not on the next render: whoever types fast is already writing the next one.
    field.value = '';
    this.text.set('');
    this.said.emit(text);
  }
}
