import { TestBed } from '@angular/core/testing';
import { EMOTIONS } from '../content/emotions';
import { FEEL_QUESTIONS } from '../content/feel-questions';
import { LanguageService } from '../core/language.service';
import { SHORT_QUESTIONS } from './face-pile';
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
    expect(root.querySelector('main a')?.textContent?.trim()).toBe('Com et sents?');
    expect(document.title).toBe('LORE — Un petit espai per a tu.');
  });

  it('shows the nine faces, named, and a question from Feel when one is chosen', async () => {
    const { fixture, root } = await render();
    const faces = [...root.querySelectorAll<HTMLButtonElement>('app-face-pile button')];
    expect(faces.map((face) => face.getAttribute('aria-label'))).toHaveLength(EMOTIONS.length);
    const tired = root.querySelector<HTMLButtonElement>('[data-emotion="tired"]')!;
    const asked = async () => {
      tired.click();
      await fixture.whenStable();
      return root.querySelector('app-face-pile p')!.textContent!.replace(/\s+/g, ' ').trim();
    };
    const first = await asked();
    expect(tired.getAttribute('aria-pressed')).toBe('true');
    expect(first.startsWith('Cansancio. ')).toBe(true);
    expect(FEEL_QUESTIONS.es.tired).toContain(first.replace('Cansancio. ', ''));
    expect(await asked()).not.toBe(first);
    expect(localStorage.length).toBe(0);
  });

  it('has at least two short questions for every face', () => {
    for (const emotion of EMOTIONS)
      expect(SHORT_QUESTIONS[emotion].length, emotion).toBeGreaterThan(1);
  });
});
