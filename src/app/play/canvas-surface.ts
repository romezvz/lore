export interface Ink {
  /** Primary colour as `r, g, b`, for rgba() strings. */
  readonly rgb: string;
  readonly primary: readonly [number, number, number];
  readonly surface: readonly [number, number, number];
}

const channels = (value: string, fallback: [number, number, number]) => {
  const parts = value.trim().split(/\s+/).map(Number);
  return parts.length === 3 && parts.every(Number.isFinite)
    ? (parts as [number, number, number])
    : fallback;
};

/**
 * Opaque colour `alpha` of the way from the surface to the ink. Unlike rgba(), overlapping
 * pieces of the same line do not add up into darker or lighter spots.
 */
export function mix(ink: Ink, alpha: number): string {
  const [r, g, b] = ink.primary.map((p, i) =>
    Math.round(ink.surface[i] + (p - ink.surface[i]) * alpha),
  );
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * A crisp, resizable 2D canvas: backing store follows the element size × devicePixelRatio
 * (capped at 2 to save battery), drawing happens in CSS pixels, and the ink colour follows the
 * theme (read from the `--color-primary` token). `onResize` runs after every size change.
 */
export class CanvasSurface {
  readonly context: CanvasRenderingContext2D;
  width = 0;
  height = 0;
  ink: Ink = { rgb: '23, 23, 23', primary: [23, 23, 23], surface: [255, 255, 255] };

  private readonly observer?: ResizeObserver;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onResize: (surface: CanvasSurface) => void,
  ) {
    this.context = canvas.getContext('2d')!;
    this.readInk();
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(canvas);
    }
  }

  /** Re-reads the ink after a theme change. */
  readInk(): void {
    const style = getComputedStyle(this.canvas);
    const primary = channels(style.getPropertyValue('--color-primary'), [23, 23, 23]);
    const surface = channels(style.getPropertyValue('--color-surface'), [255, 255, 255]);
    this.ink = { rgb: primary.join(', '), primary, surface };
  }

  clear(): void {
    this.context.clearRect(0, 0, this.width, this.height);
  }

  /** Pointer position in canvas (CSS pixel) coordinates. */
  point(event: { clientX: number; clientY: number }): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  destroy(): void {
    this.observer?.disconnect();
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * ratio);
    this.canvas.height = Math.round(rect.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.onResize(this);
  }
}
