import { TestBed } from '@angular/core/testing';
import { LanguageService } from '../core/language.service';
import { Landing } from './landing';

describe('Landing', () => {
  beforeEach(() => localStorage.clear());

  async function render() {
    const fixture = TestBed.createComponent(Landing);
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('links to Home, without the router, and stores nothing', async () => {
    const { root } = await render();
    expect(root.querySelector('h1')?.textContent?.trim()).toBe('Un pequeño espacio para ti.');
    expect(root.querySelector('main a')?.getAttribute('href')).toBe('/home');
    expect(localStorage.length).toBe(0);
  });

  it('changes language in place, tab title included', async () => {
    const { fixture, root } = await render();
    TestBed.inject(LanguageService).set('ca');
    await fixture.whenStable();
    expect(root.querySelector('main a')?.textContent?.trim()).toBe('Troba la calma');
    expect(document.title).toBe('LORE — Un petit espai per a tu.');
  });

  it('pauses the breath', async () => {
    const { fixture, root } = await render();
    const control = () => root.querySelector<HTMLButtonElement>('app-living-breath button');
    control()!.click();
    await fixture.whenStable();
    expect(root.querySelector('.breath')?.classList.contains('paused')).toBe(true);
    expect(control()!.getAttribute('aria-label')).toBe('Reproducir la animación');
  });

  it('offers no pause control when the device reduces motion', async () => {
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduced-motion'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    const { root } = await render();
    window.matchMedia = real;
    expect(root.querySelector('app-living-breath button')).toBeNull();
  });
});
