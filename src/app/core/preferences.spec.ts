import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { MotionService } from './motion.service';
import { ThemeService } from './theme.service';

describe('preferences', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    TestBed.resetTestingModule();
  });

  it('applies and saves the theme', () => {
    const theme = TestBed.inject(ThemeService);
    expect(theme.dark()).toBe(false);
    theme.toggle();
    TestBed.tick();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('lore-theme')).toBe('dark');
    theme.toggle();
    TestBed.tick();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('follows the reduced motion of the device', () => {
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduced-motion'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    const motion = TestBed.inject(MotionService);
    TestBed.tick();
    window.matchMedia = real;
    expect(motion.reduced()).toBe(true);
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(true);
  });

  it('switches language instantly and saves it', () => {
    const i18n = TestBed.inject(LanguageService);
    i18n.set('ca');
    TestBed.tick();
    expect(i18n.t().common.anotherQuestion).toBe('Una altra pregunta');
    expect(document.documentElement.lang).toBe('ca');
    expect(localStorage.getItem('lore-lang')).toBe('ca');
  });

  it('ignores unknown stored values', () => {
    localStorage.setItem('lore-theme', 'purple');
    localStorage.setItem('lore-lang', 'xx');
    expect(TestBed.inject(ThemeService).dark()).toBe(false);
    expect(TestBed.inject(LanguageService).lang()).toBe('en');
  });
});
