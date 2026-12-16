# LORE

**lore.** — A little space for yourself. Feel more. Do less.

A small, calm web app and PWA with three spaces: **Feel** (name how you feel and get a gentle question), **Play** (three quiet experiences with no goals) and **Reflect** (one question to think about). Not a productivity, journaling, tracking or meditation app. No account, no backend, no tracking: nothing you feel is ever stored.

Project documentation (brief, decisions, Stitch references, QA suite) lives outside this repository, in the NOX project folder.

## Features

- **Home:** Feel, Reflect and Play (in that order), plus a Settings button. No onboarding.
- **Feel:** nine LORE Faces (Happy, Calm, Neutral, Sad, Anxious, Stressed, Overwhelmed, Tired, Angry) with idle animations and a reaction. Picking one shows a contextual question; *Another question* never repeats the one before; *All emotions* goes back to the grid. Nothing is kept: the choice is not in the URL or in storage.
- **Play:** a selection screen leads to
  - **Orbit:** particles circling a centre; pointer, touch or arrow keys pull the field. Reset.
  - **Flow:** free drawing with strokes that fade in about six seconds. Mouse, multi-touch or arrow keys (a keyboard pen). Clear.
  - **Balance:** six shapes to drag and overlap, with gentle inertia. Tab to a shape, arrow keys move it. Reset.
  No scores, goals, timers, levels or rewards.
- **Reflect:** Today, Self, Perspective, Gratitude, Curiosity in a compact selector (bottom sheet on mobile, popover from 768 px). One question at a time, never the same one twice in a row. No text fields, no history.
- **Settings:** Appearance (System, Light, Dark), Language (English, Español, Català), Motion (System, Reduced), About (version, privacy, font licences). Every change applies at once and is the only thing stored.
- **404:** unknown addresses show a page of their own (`noindex`) with a way home.
- **PWA:** installable, works offline after the first visit.

## Stack

- Angular 22 standalone components with signals, zoneless, OnPush, client-side only. Lazy-loaded routes. `@angular/service-worker`.
- Tailwind CSS 3.4 ([tailwind.config.js](tailwind.config.js)) with the `forms` plugin.
- TypeScript strict with strict templates. Vitest unit tests (`ng test`, jsdom). Prettier. npm 11.
- Cloudflare Workers static assets ([wrangler.jsonc](wrangler.jsonc)): SPA fallback, custom domain `lore.romezvz.com`. Caching and security headers in [public/_headers](public/_headers), the same file as in PROOF and AXIS.

## Structure

- [src/styles.css](src/styles.css): **design tokens** (RGB channels in CSS variables, `:root` light and `.dark`), mapped by Tailwind to `background`, `surface`, `surface-secondary`, `primary`, `on-primary`, `on-surface`, `muted`, `border`. Shared classes: `btn-primary`, `btn-pill`, `btn-quiet`, `icon-btn`, `eyebrow`, `page`, `stage`, `focus-ring`, the Face animations and `.reduce-motion`.
- [src/fonts.css](src/fonts.css): Plus Jakarta Sans (display), Instrument Sans (UI), Spline Sans Mono (labels), self-hosted variable woff2, OFL.
- [src/app/content/](src/app/content/): **all copy**, separate from components. `ui.ts` (typed `Dictionary` for `en`, `es`, `ca`; a missing key is a build error), `feel-questions.ts` (10 per emotion), `reflect-questions.ts` (12 per category), `emotions.ts` (ids and order).
- [src/app/core/](src/app/core/): `storage.ts` (`lore-*` preference keys only), `theme.service.ts`, `language.service.ts`, `motion.service.ts`, `title-strategy.ts`, `deck.ts` (shuffled rounds, no consecutive repeat), `animation-loop.ts` (rAF that sleeps when idle and stops when hidden or destroyed), `version.ts`.
- [src/app/ui/](src/app/ui/): `face.ts` (the nine Faces), `choice-menu.ts` (native `<dialog>`: sheet on mobile, anchored popover from 768 px), `page-header.ts`, `wordmark.ts`, `icon.ts`, `art.ts`.
- [src/app/play/](src/app/play/): `play-shell.ts`, `canvas-surface.ts` (DPR, resize, theme ink) and one folder per experience. Each has a **pure model** (`*-model.ts`, no Angular, unit-tested, fixed 1/60 s steps) and a page.
- [src/app/home](src/app/home/), [feel](src/app/feel/), [reflect](src/app/reflect/), [settings](src/app/settings/): one page each.

## Conventions

- **Theme / language / motion:** `dark` and `reduce-motion` classes on `<html>`, `lang` attribute. Stored in `lore-theme`, `lore-lang`, `lore-motion`; an inline script in `index.html` applies them before first paint.
- **Privacy:** only those three keys ever reach `localStorage`. No cookies, no third-party requests, no analytics. `privacy.spec.ts` and the E2E suite check it.
- **Copy:** English is primary. Experience names (Feel, Play, Reflect, Orbit, Flow, Balance) stay in English in every language. Wording is gentle and non-clinical (`content.spec.ts` checks for clinical terms).
- **Colour:** `muted` is #666666 on light (≥ 4.98:1 on every light surface, AA) and #A3A3A3 on dark.
- **Motion:** animations stop when the page is hidden or left; `Reduced` (or the system setting) freezes Face idles and Orbit's rotation, and drops Balance inertia.
- **Accessibility:** skip link, one `h1` per page, named controls, visible focus ring, radio groups with arrow keys, keyboard alternatives in every Play experience, polite live regions for questions.

## Commands

```bash
npm start          # dev server at http://localhost:4200
npm run start:lan  # same, reachable from a phone on the local network
npm run build      # production build in dist/lore/browser (with service worker)
npm test           # unit tests (Vitest), single run
npm run lint       # Prettier check + strict typecheck of app and specs
npm run format     # Prettier over src
npm run preview    # production build served by wrangler (http://localhost:8787)
npm run deploy     # build and deploy to Cloudflare (needs `wrangler login`)
```

## Testing

1. `npm run lint && npm test && npm run build` must pass.
2. End-to-end: the Chrome suite (76 checks: routes, refresh, Feel, Play, Reflect, Settings, persistence, languages, privacy, motion, layout 320–1920 px, keyboard, console, network) lives in the NOX project folder (`03_TECHNICAL/QA`). Run it against a local build or production.
3. Manually: a real phone (touch in Orbit, Flow and Balance), a screen reader pass, and install as PWA.

## Deploy

A push to `main` deploys through Cloudflare Workers Builds (`npm run build`, then `npx wrangler deploy`, Node 24). `npm run deploy` does the same by hand. The Worker `lore` serves `dist/lore/browser` with SPA fallback; the `lore.romezvz.com` custom domain (DNS record and certificate) is managed by the route in `wrangler.jsonc`. Production: https://lore.romezvz.com.
