import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { JourneyPage } from './journey/journey-page';

/** LORE must never persist emotional content: only the two preference keys may exist. */
describe('privacy', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('scrollTo', () => {});
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('goes through a hard day and stores nothing, in the browser or in its history', async () => {
    const fixture = TestBed.createComponent(JourneyPage);
    const root: HTMLElement = fixture.nativeElement;
    const click = async (selector: string) => {
      root.querySelector<HTMLButtonElement>(selector)!.click();
      await fixture.whenStable();
    };
    await fixture.whenStable();
    expect(root.querySelectorAll('[data-emotion]').length).toBe(9);

    await click('[data-emotion="anxious"]');
    await click('[data-next]');
    await click('.chip');
    await click('[data-next]');
    expect(root.querySelector('h1')!.textContent).toBe('¿Qué te ronda la cabeza?');
    await click('.chip');
    await click('[data-next]');
    await click('[data-zone="out"]');
    await click('[data-finish]');
    expect(root.querySelector('h1')!.textContent).toBe('Lo que pesaba se queda fuera.');

    expect(location.href).not.toMatch(/anxious|end/);
    expect(JSON.stringify(history.state)).not.toMatch(/anxious|plazo|todo/i);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
