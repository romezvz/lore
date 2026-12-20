import { Routes } from '@angular/router';
import { TitleKey } from './core/title-strategy';

/** `title` holds a key of `Dictionary['titles']`; LoreTitleStrategy translates it. */
export const routes: Routes = [
  // Only reached when the app takes over from the landing (see main.ts).
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'home',
    title: 'home' satisfies TitleKey,
    loadComponent: () => import('./home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'feel',
    title: 'feel' satisfies TitleKey,
    loadComponent: () => import('./feel/feel-page').then((m) => m.FeelPage),
  },
  {
    path: 'play',
    title: 'play' satisfies TitleKey,
    loadComponent: () => import('./play/play-page').then((m) => m.PlayPage),
  },
  {
    path: 'play/orbit',
    title: 'orbit' satisfies TitleKey,
    loadComponent: () => import('./play/orbit/orbit-page').then((m) => m.OrbitPage),
  },
  {
    path: 'play/flow',
    title: 'flow' satisfies TitleKey,
    loadComponent: () => import('./play/flow/flow-page').then((m) => m.FlowPage),
  },
  {
    path: 'play/balance',
    title: 'balance' satisfies TitleKey,
    loadComponent: () => import('./play/balance/balance-page').then((m) => m.BalancePage),
  },
  {
    path: 'reflect',
    title: 'reflect' satisfies TitleKey,
    loadComponent: () => import('./reflect/reflect-page').then((m) => m.ReflectPage),
  },
  {
    path: 'settings',
    title: 'settings' satisfies TitleKey,
    loadComponent: () => import('./settings/settings-page').then((m) => m.SettingsPage),
  },
  {
    path: '**',
    title: 'notFound' satisfies TitleKey,
    loadComponent: () => import('./not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
