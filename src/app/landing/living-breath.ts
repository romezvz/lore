import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LanguageService } from '../core/language.service';
import { MotionService } from '../core/motion.service';
import { Icon } from '../ui/icon';

/**
 * The landing's Living Breath: soft circles that open and close every ten seconds around a still
 * centre. Decorative only: CSS on composited layers, no script per frame and no state beyond
 * play/pause. The movement starts at the core and reaches each ring a little later; opening is
 * quicker than closing, as in a resting breath.
 *
 * The whole composition is the pause button (WCAG 2.2.2). Its icon shows only when it helps: under
 * a mouse, with keyboard focus or while paused.
 *
 * At full breath the widest circle just fits the host, so nothing is ever clipped. With reduced
 * motion (system or Settings) the circles rest half open. The parent sets the size in `--size`.
 */
@Component({
  selector: 'app-living-breath',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block size-[var(--size)] shrink-0' },
  template: `
    <div class="breath" [class.paused]="!playing()" aria-hidden="true">
      <span class="aura"></span>
      <span class="outer"></span>
      <span class="middle"></span>
      <span class="inner"></span>
      <span class="core"></span>
      <span class="heart"></span>
    </div>
    @if (!motion.reduced()) {
      <button
        type="button"
        (click)="playing.set(!playing())"
        [attr.aria-label]="playing() ? i18n.t().landing.pause : i18n.t().landing.play"
        class="toggle focus-ring absolute inset-0 rounded-full text-muted"
        [class.paused]="!playing()"
      >
        <app-icon
          [name]="playing() ? 'pause' : 'play'"
          class="hint absolute bottom-3 right-3 size-[18px]"
        />
      </button>
    }
  `,
  styles: `
    :host {
      /* Warmer than the interface ink, so the circles belong to the background. */
      --ink: 58 46 32;
      --aura: 0.12;
      --veil: 0.09;
      --line: 0.13;
      --core: 0.34;
      --heart: 0.62;
    }
    /* Light on dark spreads: thinner veils keep the depth, and a brighter core keeps the focus. */
    :host-context(.dark) {
      --ink: 245 231 210;
      --aura: 0.09;
      --veil: 0.085;
      --line: 0.12;
      --core: 0.4;
      --heart: 0.8;
    }
    .breath {
      position: absolute;
      inset: 0;
    }
    .breath span {
      position: absolute;
      border-radius: 50%;
      /* A negative delay starts every circle already inside the cycle: no jump on load. */
      animation: breathe 10s calc(var(--lag, 0s) - 10s) infinite;
    }
    .breath.paused span {
      animation-play-state: paused;
    }
    .breath .aura {
      inset: 3.5%;
      --lag: 1.1s;
      --rest: 0.88;
      --full: 1.07;
      --dim: 0.75;
      background: radial-gradient(
        closest-side,
        rgb(var(--ink) / var(--aura)),
        rgb(var(--ink) / calc(var(--aura) * 0.4)) 62%,
        transparent
      );
    }
    /* Membranes rather than discs: clear inside and denser towards one side of the rim, each a
       little off centre, so they read as something soft and never as a target. */
    .breath .outer {
      inset: 9.5% 10.5% 7.5% 6.5%;
      --lag: 0.8s;
      --rest: 0.9;
      --full: 1.06;
      --dim: 0.78;
      --drift: 1.6%, -1.4%;
      border: 1px solid rgb(var(--ink) / calc(var(--line) * 0.7));
    }
    .breath .middle {
      inset: 13.75% 13.5% 17.25% 17.5%;
      --lag: 0.5s;
      --rest: 0.88;
      --full: 1.07;
      --dim: 0.8;
      --drift: -2%, 1.6%;
      border: 1px solid rgb(var(--ink) / var(--line));
      background: radial-gradient(
        circle at 36% 64%,
        transparent 20%,
        rgb(var(--ink) / var(--veil)) 100%
      );
    }
    .breath .inner {
      inset: 24.25% 25% 22.75% 22%;
      --lag: 0.25s;
      --rest: 0.86;
      --full: 1.08;
      --dim: 0.84;
      --drift: 1.6%, -1.8%;
      border: 1px solid rgb(var(--ink) / calc(var(--line) * 0.7));
      background: radial-gradient(
        circle at 62% 34%,
        transparent 15%,
        rgb(var(--ink) / calc(var(--veil) * 1.2)) 100%
      );
    }
    .breath .core {
      inset: 27%;
      --rest: 0.8;
      --full: 1.08;
      --dim: 0.9;
      background: radial-gradient(
        closest-side,
        rgb(var(--ink) / var(--core)),
        rgb(var(--ink) / calc(var(--core) * 0.62)) 38%,
        rgb(var(--ink) / calc(var(--core) * 0.2)) 72%,
        transparent
      );
    }
    /* The anchor: the only still point. */
    .breath .heart {
      inset: 48.6%;
      animation: none;
      background: rgb(var(--ink) / var(--heart));
    }
    .hint {
      opacity: 0;
      transition: opacity 280ms;
    }
    .toggle.paused .hint,
    .toggle:focus-visible .hint {
      opacity: 1;
    }
    /* Only real hover: on touch it would stick after a tap. */
    @media (hover: hover) {
      .toggle:hover .hint {
        opacity: 1;
      }
    }
    @keyframes breathe {
      from,
      to {
        transform: scale(var(--rest));
        opacity: var(--dim);
        animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
      }
      42% {
        transform: translate(var(--drift, 0, 0)) scale(var(--full));
        opacity: 1;
        animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
      }
    }
  `,
})
export class LivingBreath {
  protected readonly i18n = inject(LanguageService);
  protected readonly motion = inject(MotionService);
  protected readonly playing = signal(true);
}
