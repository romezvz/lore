import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject } from '@angular/core';
import { mediaQuery } from './media-query';

/**
 * Reduced motion, as set on the device. The `reduce-motion` class on <html> stops decorative CSS
 * animation, and the Play experiences drop automatic movement (they still answer the user's input).
 */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly document = inject(DOCUMENT);
  readonly reduced = mediaQuery(this.document.defaultView, '(prefers-reduced-motion: reduce)');

  constructor() {
    effect(() => this.document.documentElement.classList.toggle('reduce-motion', this.reduced()));
  }
}
