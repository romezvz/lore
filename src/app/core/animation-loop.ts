import { DestroyRef, inject } from '@angular/core';

export interface AnimationLoop {
  /** Starts the loop if it is not running (no-op when running). */
  wake(): void;
  stop(): void;
}

/**
 * requestAnimationFrame loop for what moves on its own. `frame` receives the elapsed seconds since the
 * previous frame (capped, so a long pause never makes things jump) and returns whether it still
 * has work to do: when it returns false the loop sleeps until `wake()`. The loop also stops while
 * the page is hidden and when the component is destroyed, so nothing runs off screen.
 */
export function animationLoop(frame: (dt: number) => boolean): AnimationLoop {
  const view = typeof window === 'undefined' ? null : window;
  let handle = 0;
  let last = 0;

  const tick = (time: number) => {
    const dt = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
    last = time;
    handle = frame(dt) ? (view?.requestAnimationFrame(tick) ?? 0) : 0;
    if (!handle) last = 0;
  };

  const loop: AnimationLoop = {
    wake() {
      if (handle || !view || view.document.hidden) return;
      handle = view.requestAnimationFrame(tick);
    },
    stop() {
      if (handle) view?.cancelAnimationFrame(handle);
      handle = 0;
      last = 0;
    },
  };

  const onVisibility = () => (view?.document.hidden ? loop.stop() : loop.wake());
  view?.document.addEventListener('visibilitychange', onVisibility);
  inject(DestroyRef).onDestroy(() => {
    loop.stop();
    view?.document.removeEventListener('visibilitychange', onVisibility);
  });
  return loop;
}
