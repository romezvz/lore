<p align="center">
  <a href="https://lore.romezvz.com"><img src="docs/cover.png" alt="lore. — the soft circles of the Living Breath. A little space for yourself." width="100%"></a>
</p>

<p align="center">
  <strong>A little space for yourself.</strong><br>
  <a href="https://lore.romezvz.com">lore.romezvz.com</a>
</p>

LORE is a small, calm web app with three spaces: **Feel** (name how you feel and get a gentle question), **Reflect** (one question to think about) and **Play** (three quiet experiences with no goals). It is not a productivity, journaling, tracking or meditation app. No account, no backend, no tracking: nothing you feel is ever stored.

<p align="center">
  <img src="docs/screenshots/desktop.png" alt="LORE home on desktop with Feel, Reflect and Play" width="600">
  <img src="docs/screenshots/mobile.png" alt="LORE home on a phone" width="173">
</p>

<p align="center">
  <img src="docs/screenshots/mobile-feel.png" alt="Feel, with its nine faces" width="200">
  <img src="docs/screenshots/mobile-reflect.png" alt="Reflect, one question to think about" width="200">
  <img src="docs/screenshots/mobile-orbit.png" alt="Orbit, one of the Play experiences, in the dark theme" width="200">
</p>

## Features

- **Feel:** nine LORE Faces (Happy, Calm, Neutral, Sad, Anxious, Stressed, Overwhelmed, Tired, Angry), each with its own idle animation. Picking one shows a contextual question; _Another question_ never repeats the one before.
- **Reflect:** five themes (Today, Self, Perspective, Gratitude, Curiosity), one question at a time. No text fields, no history.
- **Play:** three experiences with no scores, goals, timers or rewards.
  - **Orbit:** particles circling a centre that you pull with the pointer, touch or arrow keys.
  - **Flow:** free drawing with strokes that fade after a few seconds.
  - **Balance:** six shapes to drag and overlap, with gentle inertia.
- **Language and theme:** Spanish (the default), English and Catalan, light (the default) and dark, one tap away on the landing and Home. These are the only things LORE stores. Reduced motion follows the device.
- **PWA:** installable (from the footer on phones and tablets, with the steps on iPhone), and works offline after the first visit. The installed app opens with a two-second animation of its own; a tap skips it.

## Privacy

LORE is built so that it cannot know how you feel. The emotion you pick is not in the URL, not in storage and not sent anywhere. Only two preferences reach `localStorage` (`lore-theme`, `lore-lang`). There are no cookies, no analytics and no third-party requests: fonts are self-hosted. A unit test ([`privacy.spec.ts`](src/app/privacy.spec.ts)) and the end-to-end suite check it, and because the code is open you can check it too.

## Design and technical decisions

- **Copy lives apart from components.** All text is in [`src/app/content/`](src/app/content/): a typed dictionary per language (a missing translation is a build error), 10 questions per emotion and 12 per Reflect theme. A test keeps the wording gentle and non-clinical.
- **Pure models for Play.** Each experience has a model with no Angular in it, stepped at a fixed 1/60 s and unit-tested, plus a thin page that draws it on a canvas.
- **Animation that sleeps.** One `requestAnimationFrame` loop idles when nothing moves and stops when the page is hidden or left.
- **Keyboard alternatives everywhere.** Arrow keys pull Orbit, draw in Flow and move Balance shapes; Tab reaches every shape.
- **Reduced motion is real.** The device setting freezes the Face idles and Orbit's rotation and removes Balance inertia.
- **Native dialogs.** Selectors use `<dialog>`: a bottom sheet on mobile, an anchored popover from 768 px.

## The landing

`/` is a welcome page with the nine LORE Faces piled up: they fall in, take turns to ask a question from Feel, and can be tapped, dragged and thrown. The app starts at `/home`. [`main.ts`](src/main.ts) picks one by path. The landing has its own small chunk, runs without the router and shares the language and theme with the app. The installed app goes straight to Home.

The pile is a small physics model of its own ([`pile-model.ts`](src/app/landing/pile-model.ts), no dependencies) that sleeps as soon as nothing moves. The turns stop for good at the first touch or focus, and with reduced motion the faces are already in place and only answer. Nothing chosen there is kept or sent.

## Stack

- [Angular 22](https://angular.dev): standalone components, signals, zoneless, OnPush, client-side only, lazy-loaded routes, `@angular/service-worker`.
- TypeScript in strict mode with strict templates.
- [Tailwind CSS 3.4](https://tailwindcss.com) with design tokens as CSS variables for the light and dark themes.
- Canvas 2D for the Play experiences.
- [Vitest](https://vitest.dev) unit tests, [Prettier](https://prettier.io), and a [Puppeteer](https://pptr.dev) end-to-end suite.
- Hosted as static assets on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/).

## Getting started

Requirements: Node.js 24 (see [`.nvmrc`](.nvmrc)) and npm 11.

```bash
git clone https://github.com/romezvz/lore.git
cd lore
npm ci
npm start          # http://localhost:4200
```

## Commands

```bash
npm start          # dev server at http://localhost:4200
npm run start:lan  # same, reachable from a phone on your network
npm run build      # production build in dist/lore/browser (with service worker)
npm test           # unit tests, single run
npm run lint       # Prettier check + strict type check of app and specs
npm run format     # format src with Prettier
npm run preview    # production build served by Wrangler at http://localhost:8787
```

## Project structure

```text
src/
├── styles.css            # design tokens (light and dark), shared classes, Face animations
├── fonts.css             # self-hosted Plus Jakarta Sans and Instrument Sans
└── app/
    ├── content/          # all copy: UI dictionaries, Feel and Reflect questions, emotions
    ├── core/             # storage, theme, language, motion, question deck, animation loop, install
    ├── ui/               # Faces, choice menu, page header, footer, wordmark, icons
    ├── landing/          # welcome page at /, with the pile of faces
    ├── play/             # canvas surface + Orbit, Flow and Balance (model + page each)
    └── home/  feel/  reflect/
public/_headers           # security and caching headers for Cloudflare
e2e/                      # end-to-end suite (Puppeteer + installed Chrome)
```

## Quality

- **CI:** every push and pull request runs the Prettier check, the strict type check, the unit tests and a production build ([workflow](.github/workflows/ci.yml)).
- **End-to-end:** 96 checks in a real Chrome: the landing, the install action, the opening of the installed app, routes, Feel, Play with mouse, touch and keyboard, Reflect, language and theme, persistence, three languages, privacy (no other storage, cookies or external requests), reduced motion, layouts from 320 to 1920 px, focus and accessible names. See [`e2e/`](e2e/).
- **Accessibility:** skip link, one `h1` per page, named controls, visible focus, radio groups with arrow keys, polite live regions for questions, and AA contrast for secondary text.
- **Security:** a strict Content Security Policy limited to the app's own origin, HSTS, COOP and the usual hardening headers in [`public/_headers`](public/_headers). No runtime dependencies beyond Angular.
- **Dependencies:** Dependabot opens grouped monthly updates.

## Deployment

The app is a static build. Production runs on Cloudflare Workers static assets ([`wrangler.jsonc`](wrangler.jsonc)) with single-page-app fallback, and deploys on every push to `main` through Workers Builds. To deploy your own copy, change the Worker `name` and remove the `routes` block in `wrangler.jsonc`.

## Contributing

Issues and suggestions are welcome. Pull requests are not being accepted for now. To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

The code is released under the [MIT License](LICENSE). The LORE name, wordmark and app icons are not covered by it: see [BRAND.md](BRAND.md). Bundled fonts keep their own licences, listed in [public/licenses.txt](public/licenses.txt).

---

<p align="center"><sub>Built by <a href="https://romezvz.com">ROMEZVZ</a> · part of a small family of free, private apps with <a href="https://github.com/romezvz/proof">PROOF</a> and <a href="https://github.com/romezvz/axis">AXIS</a>.</sub></p>
