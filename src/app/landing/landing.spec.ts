import { TestBed } from '@angular/core/testing';
import { LanguageService } from '../core/language.service';
import { MotionService } from '../core/motion.service';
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
    expect(root.querySelector('h1')?.textContent?.trim()).toBe('A little space for yourself.');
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

  it('pauses the breath, and offers no control when motion is reduced', async () => {
    const { fixture, root } = await render();
    const control = () => root.querySelector<HTMLButtonElement>('app-living-breath button');
    control()!.click();
    await fixture.whenStable();
    expect(root.querySelector('.breath')?.classList.contains('paused')).toBe(true);
    expect(control()!.getAttribute('aria-label')).toBe('Play the animation');

    TestBed.inject(MotionService).set('reduced');
    await fixture.whenStable();
    expect(control()).toBeNull();
  });
});
