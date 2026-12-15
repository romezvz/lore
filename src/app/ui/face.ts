import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Emotion } from '../content/emotions';
import { MotionService } from '../core/motion.service';

/** One-off reaction per face (Web Animations API): small, quick and in character. */
const REACTIONS: Record<Emotion, { frames: Keyframe[]; duration: number }> = {
  happy: {
    frames: [
      { transform: 'translateY(0) scale(1, 1)' },
      { transform: 'translateY(2px) scale(1.06, 0.94)', offset: 0.15 },
      { transform: 'translateY(-12px) scale(0.97, 1.04)', offset: 0.45 },
      { transform: 'translateY(1px) scale(1.04, 0.96)', offset: 0.75 },
      { transform: 'translateY(0) scale(1, 1)' },
    ],
    duration: 700,
  },
  calm: {
    frames: [
      { transform: 'scale(1)' },
      { transform: 'scale(1.07)', offset: 0.45 },
      { transform: 'scale(1)' },
    ],
    duration: 1800,
  },
  neutral: {
    frames: [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-7deg)', offset: 0.3 },
      { transform: 'rotate(5deg)', offset: 0.65 },
      { transform: 'rotate(0deg)' },
    ],
    duration: 900,
  },
  sad: {
    frames: [
      { transform: 'translateY(0) scale(1, 1)' },
      { transform: 'translateY(6px) scale(1.03, 0.94)', offset: 0.5 },
      { transform: 'translateY(0) scale(1, 1)' },
    ],
    duration: 1500,
  },
  anxious: {
    frames: [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-3px) rotate(-1deg)', offset: 0.15 },
      { transform: 'translateX(3px) rotate(1deg)', offset: 0.3 },
      { transform: 'translateX(-2px)', offset: 0.45 },
      { transform: 'translateX(2px)', offset: 0.6 },
      { transform: 'translateX(-1px)', offset: 0.8 },
      { transform: 'translateX(0)' },
    ],
    duration: 600,
  },
  stressed: {
    frames: [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.08, 0.9)', offset: 0.3 },
      { transform: 'scale(0.96, 1.05)', offset: 0.6 },
      { transform: 'scale(1, 1)' },
    ],
    duration: 800,
  },
  overwhelmed: {
    frames: [
      { transform: 'scale(1) rotate(0deg)' },
      { transform: 'scale(0.95) rotate(-3deg)', offset: 0.35 },
      { transform: 'scale(1.03) rotate(2deg)', offset: 0.7 },
      { transform: 'scale(1) rotate(0deg)' },
    ],
    duration: 1100,
  },
  tired: {
    frames: [
      { transform: 'translateY(0) scale(1, 1)' },
      { transform: 'translateY(4px) scale(1.06, 0.9)', offset: 0.55 },
      { transform: 'translateY(0) scale(1, 1)' },
    ],
    duration: 1900,
  },
  angry: {
    frames: [
      { transform: 'scale(1)' },
      { transform: 'scale(1.1, 0.94)', offset: 0.25 },
      { transform: 'scale(1.08, 0.96) translateX(-1.5px)', offset: 0.45 },
      { transform: 'scale(1.08, 0.96) translateX(1.5px)', offset: 0.6 },
      { transform: 'scale(1)' },
    ],
    duration: 750,
  },
};

/**
 * A LORE Face: the nine signature figures from the Stitch export (02_lore_faces), equal in visual
 * weight and distinguishable without colour. The body uses currentColor; eyes and mouth use
 * `--cutout`, the colour of whatever the face sits on. Each face has its own slow idle motion and
 * an occasional blink (when it has open eyes); `react()` plays a short, in-character reaction.
 * Decorative: the visible label next to it names the emotion.
 */
@Component({
  selector: 'app-face',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block text-primary', 'aria-hidden': 'true' },
  template: `
    <svg #svg viewBox="0 0 96 96" class="face block h-full w-full overflow-visible">
      <g [class]="'face-idle face-idle-' + emotion()">
        @switch (emotion()) {
          @case ('happy') {
            <path
              fill="currentColor"
              d="M48 8 C61 8 69 17 76 23 C84 30 88 38 88 48 C88 60 81 68 74 75 C67 82 59 88 48 88 C37 88 29 82 22 75 C15 68 8 60 8 48 C8 38 12 30 20 23 C27 17 35 8 48 8 Z"
            />
            <g class="face-eyes">
              <circle class="cut" cx="37" cy="43" r="4" />
              <circle class="cut" cx="59" cy="43" r="4" />
            </g>
            <path class="cut-s" d="M35 55 Q48 66 61 55" stroke-width="4.5" />
          }
          @case ('calm') {
            <circle cx="48" cy="48" r="38" fill="currentColor" />
            <path class="cut-s" d="M31 44 Q36 39 41 44" stroke-width="4" />
            <path class="cut-s" d="M55 44 Q60 39 65 44" stroke-width="4" />
            <path class="cut-s" d="M40 58 Q48 63 56 58" stroke-width="4" />
          }
          @case ('neutral') {
            <rect x="12" y="12" width="72" height="72" rx="26" fill="currentColor" />
            <g class="face-eyes">
              <circle class="cut" cx="37" cy="44" r="3.8" />
              <circle class="cut" cx="59" cy="44" r="3.8" />
            </g>
            <path class="cut-s" d="M38 59 H58" stroke-width="4.2" />
          }
          @case ('sad') {
            <path
              fill="currentColor"
              d="M48 12 C63 12 79 34 79 56 C79 74 66 86 48 86 C30 86 17 74 17 56 C17 34 33 12 48 12 Z"
            />
            <g class="face-eyes">
              <circle class="cut" cx="37" cy="49" r="3.6" />
              <circle class="cut" cx="59" cy="49" r="3.6" />
            </g>
            <path class="cut-s" d="M38 66 Q48 59 58 66" stroke-width="4" />
          }
          @case ('anxious') {
            <path
              fill="currentColor"
              d="M46 11 C64 10 81 23 84 41 C87 58 76 79 56 84 C36 89 15 76 12 56 C9 37 24 12 46 11 Z"
            />
            <g class="face-eyes">
              <circle class="cut" cx="36" cy="44" r="4" />
              <circle class="cut" cx="58" cy="42" r="4" />
            </g>
            <path class="cut-s" d="M34 60 Q41 55 48 60 T62 59" stroke-width="4" />
          }
          @case ('stressed') {
            <path
              fill="currentColor"
              d="M22 18 C36 25 60 25 74 18 C85 28 85 68 74 78 C60 71 36 71 22 78 C11 68 11 28 22 18 Z"
            />
            <path class="cut-s" d="M31 40 L40 44 L31 48" stroke-width="3.8" />
            <path class="cut-s" d="M65 40 L56 44 L65 48" stroke-width="3.8" />
            <path class="cut-s" d="M38 60 H58" stroke-width="4" />
          }
          @case ('overwhelmed') {
            <circle class="ov-a" cx="38" cy="40" r="28" fill="currentColor" opacity="0.25" />
            <circle class="ov-b" cx="58" cy="38" r="26" fill="currentColor" opacity="0.25" />
            <circle cx="48" cy="54" r="31" fill="currentColor" />
            <g class="face-eyes">
              <circle class="cut" cx="38" cy="50" r="3.6" />
              <circle class="cut" cx="58" cy="50" r="3.6" />
            </g>
            <circle class="cut-s" cx="48" cy="64" r="4.8" stroke-width="3.6" />
          }
          @case ('tired') {
            <rect x="8" y="24" width="80" height="50" rx="25" fill="currentColor" />
            <path class="cut-s" d="M29 46 H40 M56 46 H67" stroke-width="4" />
            <path class="cut-s" d="M43 59 H53" stroke-width="3.8" />
          }
          @case ('angry') {
            <path
              fill="currentColor"
              stroke="currentColor"
              stroke-width="6"
              stroke-linejoin="round"
              d="M48 13 L76 26 L84 53 L70 79 L48 84 L26 79 L12 53 L20 26 Z"
            />
            <path class="cut-s" d="M31 40 L42 45 M65 40 L54 45" stroke-width="4.2" />
            <path class="cut-s" d="M36 63 L48 57 L60 63" stroke-width="4.2" />
          }
        }
      </g>
    </svg>
  `,
})
export class Face {
  readonly emotion = input.required<Emotion>();

  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly motion = inject(MotionService);
  private running?: Animation;

  /** Plays the face's reaction (skipped with reduced motion). */
  react(): void {
    if (this.motion.reduced()) return;
    const element = this.svg().nativeElement;
    if (typeof element.animate !== 'function') return;
    const { frames, duration } = REACTIONS[this.emotion()];
    this.running?.cancel();
    this.running = element.animate(frames, {
      duration,
      easing: 'cubic-bezier(0.37, 0, 0.63, 1)',
    });
  }
}
