import { Routes } from '@angular/router';
import { TitleKey } from './core/title-strategy';

/** `title` holds a key of `Dictionary['titles']`; LoreTitleStrategy translates it. */
export const routes: Routes = [
  // Only reached when the app takes over from the landing (see main.ts).
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'home',
    title: 'home' satisfies TitleKey,
    loadComponent: () => import('./journey/journey-page').then((m) => m.JourneyPage),
  },
  // Screens until 2026-12-28, now one journey; their addresses keep working.
  ...['feel', 'reflect', 'play', 'play/orbit', 'play/flow', 'play/balance', 'settings'].map(
    (path) => ({ path, pathMatch: 'full' as const, redirectTo: '/home' }),
  ),
  {
    path: '**',
    title: 'notFound' satisfies TitleKey,
    loadComponent: () => import('./not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
