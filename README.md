<p align="center">
  <a href="https://lore.romezvz.com"><img src="docs/cover.png" alt="lore. — the nine LORE Faces piled up. A little space for yourself." width="100%"></a>
</p>

<p align="center">
  <strong>A little space for yourself.</strong><br>
  <a href="https://lore.romezvz.com">lore.romezvz.com</a>
</p>

LORE is a small, calm web app to look back at your day before letting it go. You choose how you arrive, say where it comes from, let go of what weighs or keep a good moment, and leave with a conclusion made of your own answers. It takes a couple of minutes and every step can be skipped. It is not a productivity, journaling, tracking or meditation app. No account, no backend, no tracking: nothing you say is ever stored.

<p align="center">
  <img src="docs/screenshots/desktop.png" alt="The LORE landing on desktop: nine faces piled up, and Tired asking a question" width="600">
  <img src="docs/screenshots/mobile.png" alt="The start of the journey on a phone, with Overwhelmed and Tired chosen" width="173">
</p>

<p align="center">
  <img src="docs/screenshots/mobile-weigh.png" alt="Three things that weigh, piled on a squashed face" width="200">
  <img src="docs/screenshots/mobile-conclusion.png" alt="The conclusion: of three things weighing on you, only one is for tomorrow" width="200">
  <img src="docs/screenshots/mobile-moment.png" alt="A good moment to keep by holding the face, in the dark theme" width="200">
</p>

## Features

- **One guided journey** at `/home`, with nine LORE Faces (Happy, Calm, Neutral, Sad, Anxious, Stressed, Overwhelmed, Tired, Angry) to choose from, up to three. LORE answers what you tell it, and one face goes with you all the way: it changes, gets squashed by what weighs and calms down.
  - **Hard days:** pile up what weighs on the face, then throw it out with your finger. Only one thing can stay for tomorrow. Then, what would be enough for today?
  - **Good days:** choose a moment, hold the face to keep it, and think of who to share it with.
  - **An ending:** a conclusion built from your answers, which can be saved as an image drawn in the browser.
- **Writing is optional.** There is always something to tap instead.
- **Language and theme:** Spanish (the default), English and Catalan, light (the default) and dark, one tap away on the first screen. These are the only things LORE stores. Reduced motion follows the device.
- **PWA:** installable (from the footer on phones and tablets, with the steps on iPhone), and works offline after the first visit. The installed app opens with a two-second animation of its own; a tap skips it.

## Privacy

LORE is built so that it cannot know how you feel. What you choose and write lives in memory while the page is open: it is not in the URL, not in storage and not sent anywhere. The image of your conclusion is drawn on your device and only saved if you ask. Only two preferences reach `localStorage` (`lore-theme`, `lore-lang`). There are no cookies, no analytics and no third-party requests: fonts are self-hosted. A unit test ([`privacy.spec.ts`](src/app/privacy.spec.ts)) and the end-to-end suite check it, and because the code is open you can check it too.

## Design and technical decisions

- **Copy lives apart from components.** All text is in [`src/app/content/`](src/app/content/): typed dictionaries per language (a missing translation is a build error). A test keeps the wording non-clinical and the languages in step.
- **The journey is a model.** Which steps come next, what can be kept and how the conclusion reads are plain functions with unit tests ([`journey.ts`](src/app/journey/journey.ts)); the page only draws them.
- **Faces that turn into each other.** Each face is sampled into points once, and changing from one to another mixes them. The frame loop only runs while something changes.
- **Every gesture has another way.** What can be thrown can also be sent with a button, and holding works with the keyboard and with screen readers.
- **Back means one question back.** Steps are entries in the browser's history that only hold the name of the step.
- **Reduced motion is real.** Faces keep still, words do not scatter and changes are immediate.
- **Native dialogs.** The language menu uses `<dialog>`: a bottom sheet on mobile, an anchored popover from 768 px.

## The landing

`/` is a welcome page with the nine LORE Faces piled up: they fall in, take turns to ask a question, and can be tapped, dragged and thrown. The app starts at `/home`. [`main.ts`](src/main.ts) picks one by path. The landing has its own small chunk, runs without the router and shares the language and theme with the app. The installed app goes straight to the journey.

The pile is a small physics model of its own ([`pile-model.ts`](src/app/landing/pile-model.ts), no dependencies) that sleeps as soon as nothing moves. The turns stop for good at the first touch or focus, and with reduced motion the faces are already in place and only answer. Nothing chosen there is kept or sent.

## Stack

- [Angular 22](https://angular.dev): standalone components, signals, zoneless, OnPush, client-side only, lazy-loaded routes, `@angular/service-worker`.
- TypeScript in strict mode with strict templates.
- [Tailwind CSS 3.4](https://tailwindcss.com) with design tokens as CSS variables for the light and dark themes.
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
    ├── content/          # all copy: UI dictionaries, the journey, questions of the landing, emotions
    ├── core/             # storage, theme, language, motion, question deck, animation loop, install
    ├── ui/               # Faces, choice menu, footer, wordmark, icons
    ├── landing/          # welcome page at /, with the pile of faces
    └── journey/          # the guided journey: model, page, morphing face, weights, image
public/_headers           # security and caching headers for Cloudflare
e2e/                      # end-to-end suite (Puppeteer + installed Chrome)
```

## Quality

- **CI:** every push and pull request runs the Prettier check, the strict type check, the unit tests and a production build ([workflow](.github/workflows/ci.yml)).
- **End-to-end:** 68 checks in a real Chrome: the landing, the install action, the opening of the installed app, a hard and a good day from start to end with mouse, touch and keyboard, the saved image, going back, reloading, three languages, privacy (no other storage, cookies or external requests), reduced motion, every step at eight screen sizes, focus and accessible names. See [`e2e/`](e2e/).
- **Accessibility:** skip link, one `h1` per page, named controls, visible focus, polite live regions for replies, and AA contrast for secondary text.
- **Security:** a strict Content Security Policy limited to the app's own origin, HSTS, COOP and the usual hardening headers in [`public/_headers`](public/_headers). No runtime dependencies beyond Angular.
- **Dependencies:** Dependabot opens grouped monthly updates.

## Deployment

The app is a static build. Production runs on Cloudflare Workers static assets ([`wrangler.jsonc`](wrangler.jsonc)) with single-page-app fallback, and deploys on every push to `main` through Workers Builds. To deploy your own copy, change the Worker `name` and remove the `routes` block in `wrangler.jsonc`.

For a few minutes after publishing, some servers may not have the new files yet. `reloadSoon` in [`src/index.html`](src/index.html) then reloads the page, four times at most and never offline; [`missing-file.ts`](src/app/core/missing-file.ts) calls it for parts loaded on demand. Only the time of those reloads is kept, in `sessionStorage` (`lore-reload`), until the tab closes.

## Contributing

Issues and suggestions are welcome. Pull requests are not being accepted for now. To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

The code is released under the [MIT License](LICENSE). The LORE name, wordmark and app icons are not covered by it: see [BRAND.md](BRAND.md). Bundled fonts keep their own licences, listed in [public/licenses.txt](public/licenses.txt).

---

<p align="center"><sub>Built by <a href="https://romezvz.com">ROMEZVZ</a> · part of a small family of free, private apps with <a href="https://github.com/romezvz/proof">PROOF</a> and <a href="https://github.com/romezvz/axis">AXIS</a>.</sub></p>
