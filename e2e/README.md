# LORE — end-to-end checks

68 checks in an installed Chrome, driven by [puppeteer-core](https://pptr.dev): the landing (its faces falling, asking, dragged and at rest, preferences carried to the app, installed app), the footer and its install action (iPhone steps, Android dialog), the opening of the installed app, routes and reloads, the 404 page, the journey on a hard day (weights, throwing, zones, conclusion, image) and on a good one with the keyboard only, Back and Forward, language and theme, persistence, privacy (only `lore-*` keys, no cookies, no external requests), reduced motion, every step at eight screen sizes in three languages, focus and accessible names, and a clean console.

[`serve.cjs`](serve.cjs) is a small local stand-in for Cloudflare Workers static assets. It serves the production build with the rules from [`public/_headers`](../public/_headers) (Content Security Policy included), compression and the app's not-found mode, so a local run tests the same thing as production.

```bash
# from the repository root
npm run build

# in this folder
npm install
npm run serve                     # serves dist/lore/browser at http://localhost:4310
node e2e.cjs http://localhost:4310  # in a second terminal

# faster: the two parts at the same time, in two terminals
node e2e.cjs http://localhost:4310 journey
node e2e.cjs http://localhost:4310 landing

# production
node e2e.cjs https://lore.romezvz.com
```

- Chrome is found in its default location on Windows, macOS and Linux. Set `CHROME_PATH` to use another browser, and `CHROME_ARGS` to pass flags separated by `|`.
- Expected result: `68/68 passed`, or 44 and 26 by parts (two are in both).
- The suite is not part of CI because it needs a real browser and timing; run it before releasing a change.
