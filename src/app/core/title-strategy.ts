import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { Dictionary } from '../content/ui';
import { LanguageService } from './language.service';

export type TitleKey = keyof Dictionary['titles'];

/** Tab title from the route's `title` key, in the current language (updates on language change). */
@Injectable({ providedIn: 'root' })
export class LoreTitleStrategy extends TitleStrategy {
  private readonly key = signal<TitleKey>('home');

  constructor() {
    super();
    const title = inject(Title);
    const i18n = inject(LanguageService);
    effect(() => title.setTitle(i18n.t().titles[this.key()]));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.key.set((this.buildTitle(snapshot) as TitleKey | undefined) ?? 'home');
  }
}
