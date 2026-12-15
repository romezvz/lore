import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FeelPage } from './feel/feel-page';
import { ReflectPage } from './reflect/reflect-page';

/** LORE must never persist emotional content: only the three preference keys may exist. */
describe('privacy', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('Feel shows questions for a chosen emotion and stores nothing', async () => {
    const fixture = TestBed.createComponent(FeelPage);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('[data-emotion]').length).toBe(9);

    root.querySelector<HTMLButtonElement>('[data-emotion="anxious"]')!.click();
    await fixture.whenStable();
    const first = root.querySelector('h1')!.textContent!.trim();
    expect(first.endsWith('?')).toBe(true);

    root.querySelector<HTMLButtonElement>('.btn-primary')!.click();
    await fixture.whenStable();
    expect(root.querySelector('h1')!.textContent!.trim()).not.toBe(first);

    expect(location.pathname).not.toContain('anxious');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('Reflect changes question without repeating and stores nothing', async () => {
    const fixture = TestBed.createComponent(ReflectPage);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    let previous = root.querySelector('h1')!.textContent!.trim();
    for (let i = 0; i < 30; i++) {
      root.querySelector<HTMLButtonElement>('.btn-primary')!.click();
      await fixture.whenStable();
      const current = root.querySelector('h1')!.textContent!.trim();
      expect(current).not.toBe(previous);
      previous = current;
    }
    expect(localStorage.length).toBe(0);
  });
});
