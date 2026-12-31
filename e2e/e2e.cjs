// LORE end-to-end checks in installed Chrome. Usage: node e2e.cjs [baseUrl] [journey|landing].
// The two parts do not depend on each other: run them at the same time, or leave the name out for both. Env: CHROME_PATH, CHROME_ARGS (separated by |)
const puppeteer = require('puppeteer-core');
const BASE = process.argv[2] || 'http://localhost:4310';
const PART = process.argv[3];
const ORIGIN = new URL(BASE).origin;
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Installed Chrome per platform; override with CHROME_PATH. */
function defaultChrome() {
  if (process.platform === 'win32') return 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  if (process.platform === 'darwin') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return '/usr/bin/google-chrome';
}
const ROUTES = ['/home'];
/** Screens the journey replaced: their addresses open it. */
const OLD = ['/feel', '/reflect', '/play', '/play/orbit', '/play/flow', '/play/balance', '/settings'];

(async () => {
  const launch = {
    executablePath: process.env.CHROME_PATH || defaultChrome(),
    headless: true,
    args: process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split('|') : [],
  };
  const browser = await puppeteer.launch(launch);
  /** The checks read the English copy; the app itself starts in Spanish (checked on its own, with nothing saved). */
  const inEnglish = (p) =>
    p.evaluateOnNewDocument(() => {
      try {
        if (!localStorage.getItem('lore-lang')) localStorage.setItem('lore-lang', 'en');
      } catch {
        // about:blank has no storage.
      }
    });
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await inEnglish(page);
  const errors = [];
  const foreign = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(ORIGIN) && !url.startsWith('data:') && !url.startsWith('blob:')) foreign.push(url);
  });
  await page.setViewport({ width: 390, height: 844, hasTouch: false });
  const go = async (path) => {
    const response = await page.goto(BASE + path, { waitUntil: 'networkidle0' });
    await sleep(300);
    return response;
  };
  const text = (sel) => page.$eval(sel, (e) => e.textContent.trim());
  const path = () => page.evaluate(() => location.pathname);
  /** Clicks the first match, or the one with that text. */
  const press = (p, sel, label = '') =>
    p.evaluate((s, l) => {
      const e = [...document.querySelectorAll(s)].find((x) => !l || x.textContent.trim() === l);
      if (!e) throw new Error(`nothing to press: ${s} ${l}`);
      e.click();
    }, sel, label);
  const title = (p) => p.$eval('h1', (h) => h.textContent.trim());
  const middle = (p, sel, label = '') =>
    p.evaluate((s, l) => {
      const b = [...document.querySelectorAll(s)].find((x) => !l || x.textContent.trim() === l).getBoundingClientRect();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }, sel, label);
  /** Waits for the next question: answers move on by themselves. */
  const until = (p, words) => p.waitForFunction((w) => document.querySelector('h1')?.textContent.trim() === w, { timeout: 4000 }, words).then(() => true, () => false);

  if (PART !== 'landing') {
  /** Goes through the whole journey at every size, in browsers of its own, while the rest runs. */
  const sizes = [[320, 568], [360, 640], [390, 664], [390, 844], [844, 390], [768, 1024], [1280, 720], [1440, 900]];
  const reach = async (own, [w, h], lang, hard) => {
    const bad = [];
    const p = await (await own.createBrowserContext()).newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.evaluateOnNewDocument((l) => localStorage.setItem('lore-lang', l), lang);
    await p.setViewport({ width: w, height: h });
    await p.goto(BASE + '/home', { waitUntil: 'networkidle0' });
    const look = async (at) => {
      await sleep(120);
      const o = await p.evaluate(() => {
        const act = document.querySelector('.act').getBoundingClientRect();
        const root = document.documentElement;
        const middle = (s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && b.y + b.height / 2; };
        const slot = middle('.slot');
        return { x: root.scrollWidth - innerWidth, y: root.scrollHeight - innerHeight, act: act.bottom - innerHeight, face: slot ? Math.abs(Math.round(middle('.hero') - slot)) : 0 };
      });
      // Low phones may scroll a little, with the button always in view.
      const low = w < 600 && h < 700;
      if (o.x > 0 || o.act > 1 || o.face > 2 || (o.y > 0 && !low) || (o.y > 60 && h > 600 && at !== 'end')) bad.push(`${w}x${h} ${lang} ${at} ${JSON.stringify(o)}`);
    };
    await press(p, `[data-emotion="${hard ? 'overwhelmed' : 'happy'}"]`);
    if (hard) await press(p, '[data-emotion="tired"]');
    await look('arrive');
    await press(p, '[data-next]');
    await look('from');
    await press(p, '.chip');
    await sleep(500);
    if (hard) {
      for (let i = 0; i < 4; i++) await press(p, '.chip'), await sleep(30);
      await look('weigh');
      await press(p, '[data-next]');
      await look('sort');
      await press(p, '[data-zone="kept"]');
      for (let i = 0; i < 3; i++) await sleep(30), await press(p, '[data-zone="out"]');
      await press(p, '[data-next]');
      await look('enough');
    } else {
      await look('moment');
      await press(p, '.chip');
      await sleep(500);
      await look('keep');
      await press(p, '[data-next]');
      await look('share');
    }
    await press(p, '.chip');
    await sleep(500);
    await look('now');
    await press(p, '[data-next]');
    await look('end');
    await press(p, '[data-next]');
    await look('bye');
    await p.browserContext().close();
    return bad;
  };
  const measure = async () => {
    const jobs = sizes.flatMap((size, i) => [...['es', 'en', 'ca'].map((lang) => [size, lang, true]), [size, ['es', 'en', 'ca'][i % 3], false]]);
    const unfit = [];
    await Promise.all([0, 1, 2].map(async (k) => {
      const own = await puppeteer.launch(launch);
      for (let i = k; i < jobs.length; i += 3) unfit.push(...(await reach(own, ...jobs[i])));
      await own.close();
    }));
    return unfit;
  };
  const fitting = measure();
  fitting.catch(() => {}); // reported where it is awaited

  // ---------- Direct navigation and refresh ----------
  for (const route of ROUTES) {
    await go(route);
    await page.reload({ waitUntil: 'networkidle0' });
    await sleep(200);
    const h1 = await page.$$eval('h1', (l) => l.length);
    check(`direct load + refresh ${route}`, (await path()) === route && h1 === 1, `h1=${h1}`);
  }
  await go('/does-not-exist');
  check('unknown route shows the 404 page', (await path()) === '/does-not-exist' && (await page.$eval('h1', (h) => h.textContent.trim())) === 'Page not found');
  check('404 asks not to be indexed', (await page.$('meta[name="robots"][content="noindex"]')) !== null);
  await page.evaluate(() => [...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Back home').click());
  await sleep(300);
  check('404 leads back home', (await path()) === '/home' && (await page.$('meta[name="robots"]')) === null);

  const moved = [];
  for (const old of OLD) {
    await go(old);
    if ((await path()) !== '/home' || !(await page.$('app-journey-page'))) moved.push(old);
  }
  check('The addresses of the old screens open the journey', moved.length === 0, moved.join(' '));

  // ---------- A hard day ----------
  await go('/home');
  check('Nine faces, and no way on until one is chosen', (await page.$$('[data-emotion]')).length === 9 && (await page.$eval('[data-next]', (b) => getComputedStyle(b).visibility)) === 'hidden');
  for (const e of ['happy', 'calm', 'overwhelmed', 'tired']) await press(page, `[data-emotion="${e}"]`);
  await press(page, '[data-emotion="calm"]');
  await sleep(100);
  check('Up to three faces, told back in words', (await text('.note')) === 'Today you come with too much at once and tiredness.', await text('.note'));
  await press(page, '[data-next]');
  await sleep(1000);
  const placed = await page.evaluate(() => {
    const f = document.querySelector('app-journey-face').getBoundingClientRect();
    const s = document.querySelector('.slot').getBoundingClientRect();
    return Math.abs(f.x - s.x) + Math.abs(f.y - s.y) + Math.abs(f.width - s.width);
  });
  check('The hard feeling leads, its face is in place, and focus is on the question', (await title(page)) === 'Where does it come from?' && placed < 3 && (await page.evaluate(() => document.activeElement?.tagName)) === 'H1', `off by ${placed.toFixed(1)}`);
  await press(page, '.chip', 'Work');
  check('Choosing an answer moves on, and LORE replies to it', (await until(page, 'What’s weighing on you?')) && (await text('.note')).startsWith('Work sometimes follows you home.'));
  await press(page, '.chip', 'A deadline');
  await press(page, '.chip', 'Not getting to everything');
  await page.type('app-own-words input', '  Call   <b>Marta</b> 👩‍👧 ');
  await page.keyboard.press('Enter');
  for (const t of ['One', 'Two', 'Three']) {
    if (!(await page.$('app-own-words input'))) break;
    await page.type('app-own-words input', t);
    await page.keyboard.press('Enter');
    await sleep(50);
  }
  const loads = await page.$$eval('app-load-pile button', (l) => l.map((b) => b.textContent.trim()));
  check('Weights pile up in the person’s words, up to five', loads.length === 5 && loads.includes('Call <b>Marta</b> 👩‍👧') && (await page.$('app-own-words')) === null, loads.join(' | '));
  await sleep(600);
  await press(page, 'app-load-pile button', 'Two');
  await sleep(100);
  check('A tap takes one off', (await page.$$('app-load-pile button')).length === 4 && (await page.$('app-own-words')) !== null);
  await press(page, '[data-next]');
  await sleep(500);
  let from = await middle(page, 'app-load-pile button', 'A deadline');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 6, from.y - 14, { steps: 3 });
  await sleep(200);
  await page.mouse.up();
  await sleep(500);
  const returned = (await page.$$('app-load-pile button')).length;
  from = await middle(page, 'app-load-pile button', 'A deadline');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 70, from.y - 120, { steps: 5 });
  await page.mouse.up();
  await sleep(120);
  const letters = await page.$$eval('body > span', (l) => l.length);
  await sleep(1300);
  check('A short drag comes back; a throw lets go, its letters fly off and clean up', returned === 4 && (await page.$$('app-load-pile button')).length === 3 && letters > 5 && (await page.$$('body > span')).length === 0, `letters ${letters}`);
  from = await middle(page, 'app-load-pile button', 'One');
  let to = await middle(page, '[data-zone="kept"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  const lit = await page.$eval('[data-zone="kept"]', (z) => z.classList.contains('over'));
  await page.mouse.up();
  await sleep(500);
  check('Dropped on “For tomorrow” it is kept', lit && (await page.$eval('[data-zone="kept"] b', (b) => b.textContent)) === 'One');
  await press(page, 'app-load-pile button', 'Call <b>Marta</b> 👩‍👧');
  await press(page, '[data-zone="kept"]');
  await sleep(500);
  const swapped = await page.$$eval('app-load-pile button', (l) => l.map((b) => b.textContent.trim()));
  check('Only one thing can be kept: the other comes back', swapped.includes('One') && swapped.length === 2 && (await page.$eval('[data-zone="kept"] b', (b) => b.textContent)).startsWith('Call'), swapped.join(' | '));
  await press(page, '[data-zone="out"]');
  await press(page, '[data-zone="out"]');
  await sleep(200);
  check('With everything out, the face breathes', (await text('.note')) === 'It’s out. Watch it breathe.');
  await press(page, '[data-next]');
  await sleep(300);
  await page.goBack();
  await sleep(300);
  const backOne = await title(page);
  await page.goForward();
  await sleep(300);
  check('The browser’s Back goes one question back, and Forward returns', backOne === 'What can wait?' && (await title(page)) === 'What would be enough for today?' && (await path()) === '/home');
  await press(page, '.chip', 'Resting');
  await until(page, 'And now?');
  await page.focus('.range input');
  for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowRight');
  check('The slider says how you leave, also with the keyboard', (await text('.word')) === 'A little lighter' && (await page.$eval('.range input', (r) => r.getAttribute('aria-valuetext'))) === 'A little lighter');
  await press(page, '[data-next]');
  await sleep(300);
  const outcome = await page.$$eval('dl > *', (l) => l.map((e) => e.textContent.trim()));
  check('The conclusion is made of the answers', (await title(page)) === 'Of four things weighing on you, only one is for tomorrow.' && outcome.includes('Call <b>Marta</b> 👩‍👧. Only that.') && outcome.includes('Resting.') && outcome[1] === 'With too much at once and tiredness, because of work.', outcome.join(' | '));
  check('No phone numbers at the end', (await page.$('a[href^="tel:"]')) === null);
  await page.evaluate(() => {
    const create = URL.createObjectURL;
    URL.createObjectURL = (blob) => ((window.__blob = blob), create(blob));
    HTMLAnchorElement.prototype.click = function () { window.__file = this.download; };
    // Like a phone: it could share, but the image must be downloaded.
    navigator.canShare = () => true;
    navigator.share = async () => { window.__shared = true; };
    const media = window.matchMedia.bind(window);
    window.matchMedia = (query) => (query === '(pointer: coarse)' ? { matches: true } : media(query));
  });
  await press(page, '[data-save]');
  await page.waitForFunction(() => window.__blob, { timeout: 4000 });
  const image = await page.evaluate(async () => {
    const b = await createImageBitmap(window.__blob);
    return { type: window.__blob.type, w: b.width, h: b.height, file: window.__file, shared: !!window.__shared };
  });
  await sleep(100);
  check('The conclusion is downloaded as an image, without the share sheet', image.type === 'image/png' && image.w === 1080 && image.h >= 1350 && /^lore-today-\d{4}-\d\d-\d\d-\d{6}\.png$/.test(image.file) && !image.shared && (await text('[data-save]')) === 'Image saved', JSON.stringify(image));
  await press(page, '[data-next]');
  await sleep(300);
  check('The goodbye says where the answers are', (await text('.note')) === 'What you told me is only in your image.');
  await press(page, '[data-again]');
  await sleep(300);
  check('Starting again forgets everything', (await page.$$('[aria-pressed="true"]')).length === 0 && (await title(page)) === 'How are you today?');
  await page.goBack();
  await sleep(300);
  check('Back after starting again does not bring answers back', (await title(page)) === 'How are you today?');

  await press(page, '[data-emotion="sad"]');
  await press(page, '[data-next]');
  await press(page, '[data-finish]');
  await sleep(200);
  await page.reload({ waitUntil: 'networkidle0' });
  await press(page, '[data-emotion="sad"]');
  await press(page, '[data-next]');
  await sleep(200);
  await press(page, '[data-back]');
  await sleep(200);
  check('A reload half way starts again, and Back stays in the new journey', (await title(page)) === 'How are you today?');

  // ---------- A good day, only with the keyboard ----------
  await go('/home');
  await page.focus('[data-emotion="happy"]');
  await page.keyboard.press('Enter');
  await sleep(100); // the button shows once there is a face
  await page.focus('[data-next]');
  await page.keyboard.press('Enter');
  await sleep(300);
  await page.focus('.chip');
  await page.keyboard.press('Enter');
  await until(page, 'Which moment will you keep?');
  await page.focus('app-own-words input');
  await page.keyboard.type('Dinner with Lucía');
  await page.keyboard.press('Enter');
  await until(page, 'Keep it with you');
  await page.focus('[data-hold]');
  await page.keyboard.down('Enter');
  await sleep(700);
  await page.keyboard.up('Enter');
  await sleep(200);
  const early = await title(page);
  await sleep(1200);
  await page.keyboard.down('Enter');
  const heldOn = await until(page, 'It’s yours now');
  await page.keyboard.up('Enter');
  check('The moment is kept by holding, not by a short press', early === 'Keep it with you' && heldOn);
  await page.focus('[data-next]');
  await page.keyboard.press('Enter');
  await sleep(300);
  await page.focus('app-own-words input');
  await page.keyboard.type('Lucía');
  await page.keyboard.press('Enter');
  await until(page, 'And now?');
  await page.focus('[data-next]');
  await page.keyboard.press('Enter');
  await sleep(300);
  check('A good day ends with its moment and who to tell', (await title(page)) === 'Today you keep this: “Dinner with Lucía”.' && (await page.$$eval('dd', (l) => l.map((e) => e.textContent.trim()))).includes('Tell Lucía about it.'));
  const kinds = [];
  for (const e of ['happy', 'calm', 'neutral', 'sad', 'anxious', 'stressed', 'overwhelmed', 'tired', 'angry']) {
    await go('/home');
    await press(page, `[data-emotion="${e}"]`);
    for (let i = 0; i < 9 && !(await page.$('[data-again]')); i++) {
      await press(page, '[data-next]');
      await sleep(40);
    }
    if (!(await page.$('[data-again]'))) kinds.push(e);
  }
  check('With any face, every step can be skipped to the end', kinds.length === 0, kinds.join(' '));

  // ---------- Language and theme on Home, persistence ----------
  const pickLanguage = async (n) => {
    await page.click('app-preferences button[aria-haspopup="menu"]');
    await sleep(200);
    await page.click(`dialog [role="menuitemradio"]:nth-child(${n})`);
    await sleep(300);
  };
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
  await go('/home');
  if (await isDark()) await page.click('[data-theme-toggle]');
  await sleep(200);
  await page.click('[data-theme-toggle]');
  await sleep(200);
  check('Theme applies instantly', await isDark());
  await pickLanguage(1); // Español
  check('Language Español applies instantly', (await text('h1')) === '¿Cómo llegas hoy?' && (await page.evaluate(() => document.documentElement.lang)) === 'es');
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(300);
  check('Preferences persist after reload', (await isDark()) && (await text('h1')) === '¿Cómo llegas hoy?');
  await pickLanguage(3); // Català
  await press(page, '[data-emotion="sad"]');
  await press(page, '[data-next]');
  await sleep(200);
  check('Català in the journey', (await text('h1')) === 'D’on ve?' && (await text('.note')) === 'Gràcies per no dissimular-ho. Aquí hi cap.');
  await press(page, '.chip');
  await until(page, 'Què et fa mal avui?');
  await press(page, '.chip');
  // Answers are words in one language: a change leaves the faces and forgets the rest.
  for (let i = 0; i < 2; i++) await press(page, '[data-back]'), await sleep(200);
  await pickLanguage(1);
  await press(page, '[data-next]');
  await sleep(200);
  check('A change of language keeps the face and forgets answers in the other one', (await text('h1')) === '¿De dónde viene?' && (await page.$('.chip[aria-pressed="true"]')) === null);
  await page.evaluate(() => localStorage.clear());
  const licenses = await page.goto(BASE + '/licenses.txt');
  check('Licenses file served', licenses.status() === 200 && (await licenses.text()).includes('Open Font License'));

  // ---------- Privacy ----------
  const storage = await page.evaluate(async () => ({
    local: Object.keys(localStorage).sort(),
    session: sessionStorage.length,
    cookies: document.cookie,
    idb: (await indexedDB.databases?.())?.map((d) => d.name) ?? [],
  }));
  const allowed = ['lore-lang', 'lore-theme'];
  check('Only preference keys in localStorage; no cookies, session or IndexedDB', storage.local.every((k) => allowed.includes(k)) && storage.session === 0 && storage.cookies === '' && storage.idb.length === 0, JSON.stringify(storage));

  // ---------- Reduced motion (system) ----------
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await go('/home');
  await page.evaluate(() => localStorage.setItem('lore-lang', 'en'));
  await go('/home');
  const anim = await page.$eval('.face-idle', (g) => getComputedStyle(g).animationDuration);
  await press(page, '[data-emotion="overwhelmed"]');
  await press(page, '[data-next]');
  await press(page, '[data-next]');
  await sleep(100);
  await press(page, '.chip');
  await press(page, '[data-next]');
  await sleep(100);
  await press(page, '[data-zone="out"]');
  await sleep(50);
  check('Reduced motion: faces keep still and letting go does not scatter letters', parseFloat(anim) < 0.1 && (await page.$$('body > span')).length === 0 && (await text('[data-zone="out"] small')) === '1 out', anim);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  // Nothing runs while nothing changes.
  await go('/home');
  await press(page, '[data-emotion="sad"]');
  await press(page, '[data-next]');
  await sleep(1500);
  await page.evaluate(() => { window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__raf++; return raf(cb); }; });
  await sleep(500);
  const idle = await page.evaluate(() => window.__raf);
  check('The face takes no frame loop at rest', idle === 0, `${idle}`);

  // ---------- Every step on every screen (measured meanwhile) ----------
  const unfit = await fitting;
  check('Every step fits its screen with the face in its place, hard and good days, in three languages', unfit.length === 0, unfit.slice(0, 40).join(' · '));

  // ---------- Responsive: no horizontal overflow ----------
  const widths = [320, 375, 390, 600, 768, 900, 1024, 1280, 1440, 1920];
  let overflow = [];
  for (const route of ['/', ...ROUTES]) {
    await go(route);
    for (const w of widths) {
      await page.setViewport({ width: w, height: w < 768 ? 800 : 900 });
      await sleep(100);
      const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) overflow.push(`${w}${route}:${o}`);
    }
  }
  check('No horizontal scroll at 320–1920 px on any screen', overflow.length === 0, overflow.join(' '));
  await page.setViewport({ width: 1280, height: 900 });
  // ---------- Accessibility basics ----------
  let unnamed = [];
  for (const route of ['/', ...ROUTES]) {
    await go(route);
    const bad = await page.evaluate(() => [...document.querySelectorAll('a, button, [role="button"], canvas[tabindex]')].filter((e) => !(e.getAttribute('aria-label') || e.textContent.trim())).map((e) => e.outerHTML.slice(0, 60)));
    if (bad.length) unnamed.push(route + ': ' + bad.join(' | '));
  }
  check('Every control has an accessible name', unnamed.length === 0, unnamed.join(' || '));
  await go('/home');
  await page.keyboard.press('Tab');
  const firstTab = await page.evaluate(() => document.activeElement?.textContent.trim());
  await page.keyboard.press('Tab');
  const secondTab = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  check('Keyboard: skip link first, then language', firstTab === 'Skip to content' && secondTab === 'Language: EN', `${firstTab} / ${secondTab}`);
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).boxShadow);
  check('Keyboard focus is visible (ring)', ring && ring !== 'none', ring);
  await page.keyboard.press('Enter');
  await sleep(400);
  check('Keyboard: Enter opens the language menu', (await page.$('dialog [role="menuitemradio"]')) !== null && (await page.evaluate(() => document.activeElement?.getAttribute('role'))) === 'menuitemradio');
  await page.keyboard.press('Escape');

  }

  if (PART !== 'journey') {
  // ---------- Landing ----------
  const landing = await go('/');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await go('/');
  const CTA = 'main a[href="/home"]';
  const dark = () => page.$eval('html', (h) => h.classList.contains('dark'));
  check('Landing at / with one h1 and the way in', landing.status() === 200 && (await path()) === '/' && (await text('h1')) === 'A little space for yourself.' && (await page.$$('h1')).length === 1 && (await page.$(CTA)) !== null);
  // The faces, at rest (reduced motion settles them at once), with a question on screen.
  const offscreen = [], loose = [];
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const [w, h] of [[320, 568], [360, 640], [390, 664], [390, 844], [844, 390], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewport({ width: w, height: h });
    await go('/');
    const r = await page.evaluate((cta) => {
      const box = (e) => e.getBoundingClientRect();
      const faces = [...document.querySelectorAll('app-face-pile .face-idle')].map(box);
      const texts = [...document.querySelectorAll('h1, main a, main p')].map(box);
      const footer = box(document.querySelector('footer a'));
      const apart = (a, b) => a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
      return {
        cta: box(document.querySelector(cta)).bottom <= innerHeight,
        free: [0.1, 0.5, 0.9].every((x) => [0.1, 0.9].every((y) => {
          const b = box(document.querySelector(cta));
          return document.elementFromPoint(b.left + b.width * x, b.top + b.height * y)?.closest(cta);
        })),
        inside: faces.length === 9 && faces.every((b) => b.left > -b.width * 0.2 && b.right < innerWidth + b.width * 0.2 && b.top + b.height / 2 < footer.top),
        clear: texts.length === 5 && faces.every((b) => texts.every((t) => apart(b, t))),
      };
    }, CTA);
    if (!r.cta) offscreen.push(`${w}x${h}`);
    if (!r.inside || !r.clear || !r.free) loose.push(`${w}x${h}: inside ${r.inside}, clear of the text ${r.clear}, button free ${r.free}`);
  }
  check('Landing call to action on screen without scrolling', offscreen.length === 0, offscreen.join(' '));
  check('The nine faces rest on screen, clear of the text and the button, from phone to desktop', loose.length === 0, loose.join(' '));
  const poses = (p) => p.$$eval('app-face-pile button', (l) => l.map((b) => b.style.transform).join());
  const asked = (p) => p.$eval('app-face-pile p', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
  const chosen = (p) => p.$$eval('app-face-pile [aria-pressed="true"]', (l) => l.map((b) => b.dataset.emotion).join());
  const still = [await poses(page), await asked(page)];
  await sleep(1200);
  check('Reduced motion: the faces are already in place, one has asked, and nothing moves', still[1].startsWith('Tired. ') && still[0] === (await poses(page)) && still[1] === (await asked(page)));
  await page.emulateMediaFeatures([]);

  const pile = await (await browser.createBrowserContext()).newPage();
  pile.on('pageerror', (e) => errors.push(e.message));
  await inEnglish(pile);
  await pile.setViewport({ width: 1280, height: 800 });
  await pile.goto(BASE + '/', { waitUntil: 'networkidle0' });
  const falling = await poses(pile);
  await sleep(2600);
  check('The faces fall in, and one asks its question by itself', falling !== (await poses(pile)) && (await chosen(pile)) === 'tired' && (await asked(pile)).startsWith('Tired. '), await asked(pile));
  const centre = (emotion) => pile.$eval(`[data-emotion="${emotion}"]`, (e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  let at = await centre('happy');
  await pile.mouse.click(at.x, at.y);
  await sleep(300);
  const first = await asked(pile);
  await sleep(1500);
  at = await centre('happy');
  await pile.mouse.click(at.x, at.y);
  await sleep(300);
  check('Choosing a face shows its question, and another one the next time', first.startsWith('Happy. ') && (await asked(pile)).startsWith('Happy. ') && (await asked(pile)) !== first && (await chosen(pile)) === 'happy', first);
  await pile.mouse.move(20, 20);
  await sleep(6500);
  const rest = await poses(pile);
  const kept = await asked(pile);
  await sleep(700);
  check('After the first touch the turns stop, and the pile comes to rest', rest === (await poses(pile)) && kept.startsWith('Happy. '), kept);
  at = await centre('calm');
  await pile.mouse.move(at.x, at.y);
  await pile.mouse.down();
  await pile.mouse.move(at.x - 60, at.y - 320, { steps: 10 });
  await sleep(500);
  const held = await centre('calm');
  await pile.mouse.up();
  await sleep(1500);
  const dropped = await centre('calm');
  check('A face follows the drag, falls back when let go and asks nothing', Math.hypot(held.x - at.x + 60, held.y - at.y + 320) < 25 && dropped.y > held.y + 40 && (await asked(pile)) === kept, `from ${Math.round(at.x)},${Math.round(at.y)} to ${Math.round(held.x)},${Math.round(held.y)}, then ${Math.round(dropped.x)},${Math.round(dropped.y)}`);
  await pile.focus('[data-theme-toggle]');
  await pile.keyboard.press('Tab');
  const reached = await pile.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  await pile.keyboard.press('Tab');
  await pile.keyboard.press('Enter');
  await sleep(300);
  check('Keyboard: Tab goes through the faces and Enter asks', reached === 'Happy' && (await asked(pile)).startsWith('Calm. ') && (await chosen(pile)) === 'calm');
  await pile.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
  await pile.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await sleep(2600);
  at = await centre('neutral');
  await pile.touchscreen.tap(at.x, at.y);
  await sleep(300);
  check('Touch: a tap asks', (await asked(pile)).startsWith('Neutral. '), await asked(pile));
  await pile.close();
  await page.setViewport({ width: 390, height: 844 });
  await go('/');
  check('Landing stores nothing by itself', (await page.evaluate(() => Object.keys(localStorage).join())) === 'lore-lang');
  await page.click('button[aria-haspopup="menu"]');
  await sleep(300);
  await page.click('dialog [role="menuitemradio"]:nth-child(1)'); // Español
  const before = await dark();
  await page.click('[data-theme-toggle]');
  await sleep(200);
  check('Landing in Spanish, with the theme switched', (await text('h1')) === 'Un pequeño espacio para ti.' && (await text(CTA)) === '¿Cómo te sientes?' && (await page.title()) === 'LORE — Un pequeño espacio para ti.' && (await dark()) !== before);
  await page.click(CTA);
  await page.waitForSelector('app-journey-page');
  check('The way in opens Home with language and theme kept', (await path()) === '/home' && (await text('h1')) === '¿Cómo llegas hoy?' && (await dark()) !== before);
  // Back may restore the landing from the back/forward cache (no load event): it must not show old preferences.
  await page.evaluate(() => { localStorage.setItem('lore-lang', 'ca'); setTimeout(() => history.back()); });
  await sleep(2500);
  check('Back returns to the landing, up to date with the app', (await path()) === '/' && (await text('h1')) === 'Un petit espai per a tu.');
  await page.evaluate(() => localStorage.clear());
  const installed = await (await browser.createBrowserContext()).newPage();
  installed.on('pageerror', (e) => errors.push(e.message));
  await installed.evaluateOnNewDocument(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q) => real(q.includes('standalone') ? 'all' : q);
  });
  await installed.goto(BASE + '/', { waitUntil: 'networkidle0' });
  check('The installed app starts at Home, also from /', (await installed.evaluate(() => location.pathname)) === '/home' && (await installed.$('app-journey-page')) !== null);
  await installed.close();
  const manifest = await page.evaluate(() => fetch('/manifest.webmanifest').then((r) => r.json()));
  check('Manifest starts at /home and keeps its id', manifest.start_url === '/home' && manifest.id === '/');

  await page.setViewport({ width: 1280, height: 800 });
  await go('/home');
  // ---------- Footer ----------
  //: the signature alone where the app cannot be installed; elsewhere, also the install action
  check('desktop footer is only the signature', await page.evaluate(() => !document.querySelector('[data-install]') && document.querySelector('app-site-footer a')?.target === '_blank'));
  const phone = async (setup, as = null) => {
    const p = await (await browser.createBrowserContext()).newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    if (as) await p.setUserAgent({ userAgent: as });
    await p.setViewport({ width: 390, height: 664, isMobile: true, hasTouch: true });
    await inEnglish(p);
    await p.evaluateOnNewDocument(setup);
    await p.goto(BASE + '/home', { waitUntil: 'networkidle0' });
    await sleep(300);
    return p;
  };
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
  const ios = await phone(() => {}, IPHONE);
  await ios.tap('[data-install]');
  const steps = await ios.$eval('app-site-footer dialog', (d) => ({ open: d.open, title: d.querySelector('h2').textContent, steps: d.querySelectorAll('li').length, fits: d.getBoundingClientRect().bottom <= innerHeight && d.getBoundingClientRect().top >= 0 }));
  check('iPhone: install explains the three steps', steps.open && steps.steps === 3 && steps.title === 'Add LORE to your home screen' && steps.fits, JSON.stringify(steps));
  await ios.tap('app-site-footer dialog button');
  check('the steps close and give focus back', await ios.evaluate(() => !document.querySelector('app-site-footer dialog').open && document.activeElement?.hasAttribute('data-install')));
  await ios.close();
  const android = await phone(() => {
    // The browser's offer arrives before the app has started.
    document.addEventListener('DOMContentLoaded', () => {
      const event = new Event('beforeinstallprompt', { cancelable: true });
      event.prompt = async () => { window.__prompted = true; };
      event.userChoice = Promise.resolve({ outcome: 'accepted' });
      dispatchEvent(event);
    });
  });
  const offered = (await android.$('[data-install]')) !== null;
  await android.tap('[data-install]');
  await sleep(200);
  check('Android: install opens the browser dialog, then only the signature stays', offered && (await android.evaluate(() => window.__prompted && !document.querySelector('[data-install]') && !!document.querySelector('app-site-footer a'))));
  await android.close();
  const added = await phone(() => Object.defineProperty(navigator, 'standalone', { value: true }), IPHONE);
  check('installed: no install action', (await added.$('[data-install]')) === null && (await added.$('app-site-footer a')) !== null);
  await added.close();
  // Opening of the installed app
  const opened = await phone(() => {
    Object.defineProperty(navigator, 'standalone', { value: true });
    const log = (window.__opening = {});
    const watch = () => {
      const cover = document.querySelector('app-opening');
      if (cover?.classList.contains('run')) log.from ??= performance.now();
      if (!cover && log.from) log.to ??= performance.now();
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await opened.waitForFunction(() => window.__opening.to, { timeout: 8000 }).catch(() => {});
  const lasted = await opened.evaluate(() => Math.round(window.__opening.to - window.__opening.from));
  check('installed: the opening plays for two seconds', lasted > 1900 && lasted < 2400, `${lasted} ms`);
  await opened.goto(opened.url(), { waitUntil: 'domcontentloaded' });
  await opened.waitForSelector('app-opening.run');
  await opened.touchscreen.tap(195, 400);
  await sleep(150);
  const skipped = (await opened.$('app-opening')) === null && (await opened.evaluate(() => performance.now() - window.__opening.from < 1500));
  await opened.reload({ waitUntil: 'networkidle0' });
  check('a tap skips the opening, and a reload does not play it', skipped && (await opened.evaluate(() => !window.__opening.from)));
  await opened.close();
  await page.bringToFront();

  const fresh = await (await browser.createBrowserContext()).newPage();
  await fresh.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await fresh.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });
  await fresh.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'language', { value: 'en-US' }));
  const themes = [];
  for (const u of ['/', '/home']) {
    await fresh.goto(BASE + u, { waitUntil: 'networkidle0' });
    themes.push(await fresh.$eval('html', (h) => h.classList.contains('dark') || h.lang !== 'es' || (location.pathname === '/' && localStorage.length > 0)));
  }
  check('light and in Spanish by default, whatever the system uses, and the landing stores nothing', themes.every((dark) => dark === false), themes.join(' '));
  await fresh.close();
  await page.bringToFront();

  }

  // ---------- Console and network ----------
  check('No console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  check('No requests to other origins', foreign.length === 0, foreign.slice(0, 3).join(' | '));

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
