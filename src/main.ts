import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig, landingConfig } from './app/app.config';
import { reloadIfMissingFile } from './app/core/missing-file';
import { browserStorage } from './app/core/storage';

// The landing lives at /, in its own chunk and without the router. Everything else is the app,
// which starts at /home. The installed app never shows the landing, including copies installed
// when Home lived at /.
const installed =
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const start =
  location.pathname === '/' && !installed
    ? import('./app/landing/landing').then((m) => bootstrapApplication(m.Landing, landingConfig))
    : bootstrapApplication(App, appConfig);

// The landing and the app are separate pages, and Back may bring one back frozen as it was. If a
// preference changed meanwhile in the other, start it again.
const preferences = () => JSON.stringify(browserStorage(window));
let seen = preferences();
addEventListener('pagehide', () => (seen = preferences()));
addEventListener('pageshow', (event) => {
  if (event.persisted && preferences() !== seen) location.reload();
});

start.catch((error: unknown) => {
  console.error(error);
  reloadIfMissingFile(error);
});
