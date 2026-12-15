import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from './icon';

export interface ChoiceOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

const DESKTOP = '(min-width: 768px)';
const GAP = 8;

/**
 * The compact selector approved in Stitch (Reflect categories, Settings language). One native
 * modal <dialog>: below 768 px it is a floating sheet at the bottom of the screen; from 768 px it
 * opens as a popover anchored under its trigger. The dialog gives focus trapping, Escape and
 * focus return for free; arrow keys, Home and End move between options. The parent owns the
 * trigger and calls `open(trigger)`.
 */
@Component({
  selector: 'app-choice-menu',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="choice-menu m-0 w-auto max-w-none overflow-visible border-0 bg-transparent p-0 text-on-surface"
      [attr.aria-label]="label()"
      (click)="onDialogClick($event)"
      (close)="isOpen.set(false)"
      (keydown)="onKeydown($event)"
    >
      <div
        #panel
        role="menu"
        [attr.aria-label]="label()"
        class="flex animate-surface-enter flex-col gap-1 rounded-xl border border-border bg-surface p-4 md:p-2 md:shadow-sm"
      >
        @for (option of options(); track option.value) {
          @let selected = option.value === value();
          <button
            type="button"
            role="menuitemradio"
            [attr.aria-checked]="selected"
            (click)="pick(option.value)"
            class="focus-ring flex min-h-12 w-full items-center justify-between gap-4 rounded-md px-4 text-left text-label-lg transition-colors duration-state-change md:min-h-11 md:text-label-md"
            [class]="selected ? 'bg-surface-secondary' : 'hover:bg-background'"
          >
            <span>{{ option.label }}</span>
            @if (selected) {
              <app-icon name="check" class="size-[18px]" />
            }
          </button>
        }
      </div>
    </dialog>
  `,
})
export class ChoiceMenu<T extends string> {
  readonly label = input.required<string>();
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  readonly value = input.required<T>();
  /** Popover alignment under the trigger (tablet and desktop). */
  readonly align = input<'center' | 'end'>('center');
  readonly choose = output<T>();

  readonly isOpen = signal(false);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly onResize = () => this.close();

  open(trigger: HTMLElement): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) return;
    this.place(dialog, trigger);
    dialog.showModal();
    this.isOpen.set(true);
    this.view?.addEventListener('resize', this.onResize, { once: true });
    const items = this.items();
    (items.find((item) => item.getAttribute('aria-checked') === 'true') ?? items[0])?.focus();
  }

  close(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) dialog.close();
    this.view?.removeEventListener('resize', this.onResize);
  }

  protected pick(value: T): void {
    this.close();
    if (value !== this.value()) this.choose.emit(value);
  }

  /** A click on the dialog itself (not the panel) is a click on the backdrop. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const items = this.items();
    const current = items.indexOf(event.target as HTMLButtonElement);
    const next =
      event.key === 'ArrowDown'
        ? (current + 1) % items.length
        : event.key === 'ArrowUp'
          ? (current - 1 + items.length) % items.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? items.length - 1
              : -1;
    if (next < 0) return;
    event.preventDefault();
    items[next]?.focus();
  }

  private items(): HTMLButtonElement[] {
    return Array.from(this.panel().nativeElement.querySelectorAll('button'));
  }

  private place(dialog: HTMLDialogElement, trigger: HTMLElement): void {
    const style = dialog.style;
    if (!this.view?.matchMedia(DESKTOP).matches) {
      // Floating sheet: full width with the Stitch 16 px inset, at the bottom, above the safe area.
      style.cssText =
        'position:fixed;inset:auto 0 0 0;margin:0 auto;width:calc(100% - 32px);max-width:358px;' +
        'padding-bottom:max(16px, env(safe-area-inset-bottom));';
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const width = this.align() === 'end' ? 220 : 240;
    const left =
      this.align() === 'end' ? rect.right - width : rect.left + rect.width / 2 - width / 2;
    const maxLeft = (this.view?.innerWidth ?? width) - width - GAP;
    style.cssText =
      `position:fixed;margin:0;width:${width}px;top:${Math.round(rect.bottom + GAP)}px;` +
      `left:${Math.round(Math.min(Math.max(GAP, left), maxLeft))}px;`;
  }
}
