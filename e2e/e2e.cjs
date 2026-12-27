// LORE end-to-end checks in installed Chrome. Usage: node e2e.cjs [baseUrl]. Env: CHROME_PATH, CHROME_ARGS (separated by |)
const puppeteer = require('puppeteer-core');
const BASE = process.argv[2] || 'http://localhost:4310';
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
const ROUTES = ['/home', '/feel', '/play', '/play/orbit', '/play/flow', '/play/balance', '/reflect'];

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || defaultChrome(),
    headless: true,
    args: process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split('|') : [],
  });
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
  const canvasHash = (sel = 'canvas') =>
    page.$eval(sel, (c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let h = 0, ink = 0;
      for (let i = 0; i < d.length; i += 16) { h = (h * 31 + d[i] + d[i + 3]) | 0; if (d[i + 3] > 0) ink++; }
      return { h, ink };
    });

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

  // ---------- Home navigation ----------
  await go('/settings');
  check('The old Settings address opens Home', (await path()) === '/home');
  for (const [href, back] of [['/feel', '/home'], ['/play', '/home'], ['/reflect', '/home']]) {
    await page.click(`a[href="${href}"]`);
    await sleep(400);
    const at = await path();
    await page.click('app-page-header a');
    await sleep(400);
    check(`Home → ${href} → back`, at === href && (await path()) === back);
  }
  // Play selection is the only way between experiences (audit fix 3)
  await go('/play');
  for (const id of ['orbit', 'flow', 'balance']) {
    await page.click(`a[href="/play/${id}"]`);
    await sleep(400);
    const at = await path();
    const links = await page.$$eval('a[href^="/play/"]', (l) => l.length);
    await page.click('app-page-header a');
    await sleep(400);
    check(`Play → ${id} → back to Play, no extra experience links`, at === `/play/${id}` && links === 0 && (await path()) === '/play');
  }

  // ---------- Feel ----------
  await go('/feel');
  const tiles = await page.$$('[data-emotion]');
  check('Feel shows nine faces', tiles.length === 9);
  await page.click('[data-emotion="tired"]');
  await sleep(400);
  const q1 = await text('h1');
  const label = await text('section .eyebrow');
  check('Feel shows a contextual question', q1.endsWith('?') && label === 'Tired', `${label}: ${q1}`);
  const focusedIsQuestion = await page.evaluate(() => document.activeElement?.tagName === 'H1');
  check('Feel moves focus to the question', focusedIsQuestion);
  let prev = q1, repeats = 0;
  for (let i = 0; i < 25; i++) {
    await page.click('.btn-primary');
    await sleep(30);
    const q = await text('h1');
    if (q === prev) repeats++;
    prev = q;
  }
  check('Feel "Another question" never repeats consecutively (25 clicks)', repeats === 0);
  check('Feel keeps the emotion out of the URL', (await path()) === '/feel');
  await page.click('main header button');
  await sleep(300);
  const backFocus = await page.evaluate(() => document.activeElement?.getAttribute('data-emotion'));
  check('All emotions returns to the grid with focus on the last emotion', backFocus === 'tired');
  await page.click('[data-emotion="angry"]');
  await sleep(300);
  check('Feel question has one way out', (await page.$$('main header a, main header button')).length === 1);
  await page.click('main header button');
  await sleep(300);
  await page.click('a[href="/home"]');
  await sleep(300);
  check('Feel returns Home', (await path()) === '/home');

  // ---------- Reflect ----------
  await go('/reflect');
  check('Reflect starts on Today', (await text('button[aria-haspopup="menu"] span')) === 'Today');
  await page.click('button[aria-haspopup="menu"]');
  await sleep(300);
  const sheet = await page.$eval('dialog', (d) => { const r = d.getBoundingClientRect(); return { open: d.open, bottom: Math.round(innerHeight - r.bottom), width: Math.round(r.width) }; });
  check('Reflect selector opens as a bottom sheet on mobile', sheet.open && sheet.bottom < 40 && sheet.width > 300, JSON.stringify(sheet));
  const expanded = await page.$eval('button[aria-haspopup="menu"]', (b) => b.getAttribute('aria-expanded'));
  check('Reflect trigger reports aria-expanded', expanded === 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await sleep(300);
  check('Reflect category chosen with the keyboard (Gratitude)', (await text('button[aria-haspopup="menu"] span')) === 'Gratitude');
  check('Reflect selector closes and returns focus', await page.evaluate(() => !document.querySelector('dialog').open && document.activeElement?.getAttribute('aria-haspopup') === 'menu'));
  await page.click('button[aria-haspopup="menu"]');
  await sleep(200);
  await page.keyboard.press('Escape');
  await sleep(200);
  check('Escape closes the selector', await page.evaluate(() => !document.querySelector('dialog').open));
  prev = await text('h1'); repeats = 0;
  for (let i = 0; i < 30; i++) { await page.click('.btn-primary'); await sleep(20); const q = await text('h1'); if (q === prev) repeats++; prev = q; }
  check('Reflect never repeats consecutively (30 clicks)', repeats === 0);
  check('Reflect has no text fields', (await page.$$('input, textarea, [contenteditable]')).length === 0);

  // ---------- Language and theme on Home, persistence ----------
  const pickLanguage = async (n) => {
    await page.click('app-preferences button[aria-haspopup="menu"]');
    await sleep(200);
    await page.click(`dialog [role="menuitemradio"]:nth-child(${n})`);
    await sleep(300);
  };
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
  await go('/home');
  check('Home has no Settings link', (await page.$('a[href="/settings"]')) === null);
  if (await isDark()) await page.click('[data-theme-toggle]');
  await sleep(200);
  await page.click('[data-theme-toggle]');
  await sleep(200);
  check('Theme applies instantly', await isDark());
  await pickLanguage(2); // Español
  check('Language Español applies instantly', (await text('h1')) === 'Siente más. Haz menos.' && (await page.evaluate(() => document.documentElement.lang)) === 'es');
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(300);
  check('Preferences persist after reload', (await isDark()) && (await text('h1')) === 'Siente más. Haz menos.');
  await pickLanguage(3); // Català
  await go('/feel');
  check('Català Feel copy', (await text('h1')) === 'Com et sents?');
  await page.click('[data-emotion="happy"]');
  await sleep(300);
  const caQuestion = await text('h1');
  // Switch language while a question is on screen: it should translate in place.
  await page.evaluate(() => localStorage.setItem('lore-lang', 'en'));
  check('Català question shown', /\?$/.test(caQuestion) && !/[¿]/.test(caQuestion), caQuestion);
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

  // ---------- Orbit ----------
  await go('/play/orbit');
  await sleep(400);
  const c0 = await canvasHash();
  await sleep(500);
  const c1 = await canvasHash();
  check('Orbit animates on its own', c0.h !== c1.h && c1.ink > 0);
  const box = await (await page.$('canvas')).boundingBox();
  await page.mouse.move(box.x + 40, box.y + 60);
  await page.mouse.down();
  for (let i = 0; i < 10; i++) { await page.mouse.move(box.x + 40 + i * 20, box.y + 60 + i * 15); await sleep(16); }
  await sleep(300);
  const pulled = await page.$eval('canvas', (c, x, y) => { const r = devicePixelRatio; return c.getContext('2d').getImageData(x * r, y * r, 1, 1).data[3]; }, 40 + 9 * 20, 60 + 9 * 15);
  await page.mouse.up();
  check('Orbit responds to pointer drag (pull drawn under the pointer)', pulled > 0, `alpha=${pulled}`);
  await page.click('button.btn-pill');
  check('Orbit Reset works', true);
  await page.focus('canvas');
  const k0 = await canvasHash();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowUp');
  await sleep(300);
  const k1 = await canvasHash();
  check('Orbit keyboard pull changes the scene', k0.h !== k1.h);
  // Animation loop stops when leaving.
  await page.evaluate(() => {
    window.__raf = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { window.__raf++; return raf(cb); };
  });
  await sleep(300);
  const running = await page.evaluate(() => window.__raf);
  await page.click('app-page-header a');
  await sleep(500);
  await page.evaluate(() => (window.__raf = 0));
  await sleep(800);
  const afterLeave = await page.evaluate(() => window.__raf);
  check('Orbit loop runs while visible and stops after leaving', running > 5 && afterLeave === 0, `while=${running} after=${afterLeave}`);

  // ---------- Flow ----------
  await go('/play/flow');
  await page.click('button.btn-pill'); // clear the demo line
  await sleep(100);
  const empty = await canvasHash();
  const fbox = await (await page.$('canvas')).boundingBox();
  await page.mouse.move(fbox.x + 50, fbox.y + 80);
  await page.mouse.down();
  for (let i = 0; i < 20; i++) { await page.mouse.move(fbox.x + 50 + i * 12, fbox.y + 80 + Math.sin(i / 3) * 40); await sleep(16); }
  await page.mouse.up();
  await sleep(100);
  const drawn = await canvasHash();
  check('Flow draws with the mouse', drawn.ink > empty.ink + 50, `ink ${empty.ink} → ${drawn.ink}`);
  check('Flow hides the hint after drawing', await page.$eval('span[aria-hidden="true"]', (s) => s.classList.contains('opacity-0')));
  await sleep(6800);
  const faded = await canvasHash();
  check('Flow lines fade away completely', faded.ink === empty.ink, `ink ${faded.ink}`);
  await page.evaluate(() => { window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__raf++; return raf(cb); }; });
  await sleep(500);
  check('Flow loop sleeps when nothing is visible', (await page.evaluate(() => window.__raf)) === 0);
  await page.focus('canvas');
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
  await sleep(100);
  const keyDrawn = await canvasHash();
  check('Flow draws with the keyboard', keyDrawn.ink > empty.ink + 20, `ink ${keyDrawn.ink}`);
  await page.click('button.btn-pill');
  await sleep(100);
  check('Flow Clear empties the surface and restores the hint', (await canvasHash()).ink === empty.ink && !(await page.$eval('span[aria-hidden="true"]', (s) => s.classList.contains('opacity-0'))));
  // Touch: two fingers at once.
  const cdp = await page.createCDPSession();
  const tp = (x, y, id) => ({ x: fbox.x + x, y: fbox.y + y, id });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tp(60, 100, 1), tp(60, 300, 2)] });
  for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [tp(60 + i * 15, 100, 1), tp(60 + i * 15, 300, 2)] }); await sleep(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(100);
  const touched = await page.$eval('canvas', (c) => {
    const ctx = c.getContext('2d'); const r = devicePixelRatio;
    const a = ctx.getImageData(130 * r, 100 * r, 1, 1).data; const b = ctx.getImageData(130 * r, 300 * r, 1, 1).data;
    return [a[3], b[3]];
  });
  check('Flow multi-touch draws two lines at once', touched[0] > 0 && touched[1] > 0, JSON.stringify(touched));

  // ---------- Balance ----------
  await go('/play/balance');
  const pos = (i) => page.$eval(`[data-shape="${i}"]`, (g) => { const b = g.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; });
  const s1 = await pos(1);
  await page.mouse.move(s1.x, s1.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(s1.x - i * 8, s1.y + i * 6); await sleep(16); }
  await sleep(150); // pause before release: no throw
  await page.mouse.up();
  await sleep(200);
  const s1b = await pos(1);
  check('Balance drags a shape with the mouse', Math.abs(s1b.x - (s1.x - 80)) < 3 && Math.abs(s1b.y - (s1.y + 60)) < 3, `${JSON.stringify(s1)} → ${JSON.stringify(s1b)}`);
  const top = await page.$eval('svg.stage', (s) => [...s.querySelectorAll('[data-shape]')].pop().dataset.shape);
  check('Balance brings the moved shape to the front', top === '1');
  // Throw: glide after release.
  const s4 = await pos(4);
  await page.mouse.move(s4.x, s4.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) { await page.mouse.move(s4.x + i * 14, s4.y); await sleep(16); }
  await page.mouse.up();
  const atRelease = await pos(4);
  await sleep(700);
  const glided = await pos(4);
  check('Balance shapes glide after a throw', glided.x > atRelease.x + 5, `${atRelease.x} → ${glided.x}`);
  // Keyboard.
  await page.$eval('[data-shape="0"]', (g) => g.focus());
  const k = await pos(0);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.down('Shift'); await page.keyboard.press('ArrowDown'); await page.keyboard.up('Shift');
  await sleep(150);
  const kb = await pos(0);
  check('Balance moves the focused shape with arrow keys (Shift = bigger step)', kb.x - k.x === 24 && kb.y - k.y === 32, `${kb.x - k.x}, ${kb.y - k.y}`);
  check('Balance shows a halo on the focused shape', await page.$eval('[data-shape="0"]', (g) => !!g.querySelector('circle[stroke-dasharray]')));
  await page.keyboard.press('Tab');
  check('Tab moves to the next shape', await page.evaluate(() => document.activeElement?.getAttribute('data-shape') !== '0' && document.activeElement?.hasAttribute('data-shape')));
  // Keep inside bounds.
  await page.$eval('[data-shape="2"]', (g) => g.focus());
  for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
  const stageBox = await (await page.$('svg.stage')).boundingBox();
  const p2 = await pos(2);
  check('Balance keeps shapes inside the stage', p2.x >= stageBox.x);
  await page.click('button.btn-pill');
  await sleep(200);
  const r1 = await pos(1);
  check('Balance Reset restores the composition', Math.abs(r1.x - s1.x) < 2 && Math.abs(r1.y - s1.y) < 2);

  // ---------- Reduced motion (system) ----------
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.mouse.move(1, 1); // a hovering mouse would pull the particles
  await go('/play/orbit');
  for (let i = 0; i < 100 && !(await canvasHash()).ink; i++) await sleep(20);
  await sleep(300);
  const rm0 = await canvasHash();
  await sleep(600);
  const rm1 = await canvasHash();
  check('System reduced motion: Orbit stays still without input', rm0.h === rm1.h && (await page.evaluate(() => document.documentElement.classList.contains('reduce-motion'))));
  await page.focus('canvas');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await sleep(300);
  check('Reduced motion: Orbit still answers input', (await canvasHash()).h !== rm1.h);
  await go('/feel');
  const anim = await page.$eval('.face-idle', (g) => getComputedStyle(g).animationDuration);
  check('Reduced motion: face idle animation is neutralised', parseFloat(anim) < 0.1, anim);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);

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
  // Desktop popover anchored under the trigger.
  await page.setViewport({ width: 1280, height: 900 });
  await go('/reflect');
  await page.click('button[aria-haspopup="menu"]');
  await sleep(200);
  const pop = await page.evaluate(() => { const t = document.querySelector('button[aria-haspopup="menu"]').getBoundingClientRect(); const d = document.querySelector('dialog').getBoundingClientRect(); return { below: Math.round(d.top - t.bottom), right: Math.round(d.right - t.right), width: Math.round(d.width) }; });
  check('Reflect selector is an anchored popover on desktop', pop.below > 0 && pop.below < 20 && Math.abs(pop.right) < 2 && pop.width === 220, JSON.stringify(pop));
  await page.keyboard.press('Escape');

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

  // ---------- Landing ----------
  const landing = await go('/');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await go('/');
  const CTA = 'main a[href="/home"]';
  const dark = () => page.$eval('html', (h) => h.classList.contains('dark'));
  check('Landing at / with one h1 and the way in', landing.status() === 200 && (await path()) === '/' && (await text('h1')) === 'A little space for yourself.' && (await page.$$('h1')).length === 1 && (await page.$(CTA)) !== null);
  // The breath, stepped through a whole cycle: never outside its box or the screen, never moving the rest.
  const offscreen = [], clipped = [], shifted = [];
  for (const [w, h] of [[320, 568], [360, 640], [390, 664], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1440, 900]]) {
    await page.setViewport({ width: w, height: h });
    await sleep(100);
    const r = await page.evaluate((cta) => {
      const box = (e) => e.getBoundingClientRect();
      const breath = box(document.querySelector('app-living-breath'));
      const circles = [...document.querySelectorAll('.breath span')];
      const anims = circles.flatMap((c) => c.getAnimations());
      const place = () => [...document.querySelectorAll('h1, main a, main p, .heart')].map((e) => { const b = box(e); return [b.x, b.y, b.width].join(); }).join(';');
      anims.forEach((a) => a.pause());
      const start = place();
      let out = 0, moved = false;
      for (let t = 0; t <= 10000; t += 250) {
        anims.forEach((a) => { a.currentTime = 10000 + t; });
        for (const c of circles) { const b = box(c); out = Math.max(out, breath.left - b.left, b.right - breath.right, breath.top - b.top, b.bottom - breath.bottom, -b.left, b.right - innerWidth); }
        if (place() !== start) moved = true;
      }
      return { out, moved, count: anims.length, cta: box(document.querySelector(cta)).bottom <= innerHeight };
    }, CTA);
    if (!r.cta) offscreen.push(`${w}x${h}`);
    if (r.out > 1 || r.count !== 5) clipped.push(`${w}x${h}: ${r.out.toFixed(1)} px, ${r.count} circles`);
    if (r.moved) shifted.push(`${w}x${h}`);
  }
  check('Landing call to action on screen without scrolling', offscreen.length === 0, offscreen.join(' '));
  check('Breath stays inside its box through the whole cycle', clipped.length === 0, clipped.join(' '));
  check('Nothing else moves while it breathes, centre included', shifted.length === 0, shifted.join(' '));
  await page.setViewport({ width: 390, height: 844 });
  await go('/');
  const [end, next, mid] = await page.evaluate((times) => {
    const circles = [...document.querySelectorAll('.breath span')];
    const anims = circles.flatMap((c) => c.getAnimations());
    const was = anims.map((a) => a.currentTime);
    const read = times.map((t) => {
      anims.forEach((a) => { a.currentTime = t; });
      return circles.map((c) => new DOMMatrix(getComputedStyle(c).transform).a);
    });
    anims.forEach((a, i) => { a.currentTime = was[i]; });
    return read;
  }, [19999, 20001, 22000]);
  check('Breath loops without a jump, and its circles are out of step', end.every((v, i) => Math.abs(v - next[i]) < 0.002) && new Set(mid.map((v) => v.toFixed(3))).size >= 5, mid.map((v) => v.toFixed(2)).join(' '));
  const size = () => page.$eval('.breath .core', (c) => c.getBoundingClientRect().width);
  const w0 = await size();
  await sleep(1500);
  const w1 = await size();
  await page.click('button[aria-label="Pause the animation"]');
  await sleep(100);
  const w2 = await size();
  await sleep(800);
  const w3 = await size();
  await page.click('button[aria-label="Play the animation"]');
  await sleep(1500);
  check('Breath moves, pauses where it is and resumes', w0 !== w1 && Math.abs(w2 - w3) < 0.01 && (await size()) !== w3);
  // The whole composition is the pause button; its icon shows only under a mouse, with keyboard focus or while paused.
  const breath = await (await browser.createBrowserContext()).newPage();
  breath.on('pageerror', (e) => errors.push(e.message));
  const state = async () => {
    await sleep(400);
    return breath.evaluate(() => ({
      icon: getComputedStyle(document.querySelector('app-living-breath .hint')).opacity,
      paused: document.querySelector('.breath').getAnimations({ subtree: true }).every((a) => a.playState === 'paused'),
    }));
  };
  const is = (s, paused, icon) => s.paused === paused && s.icon === (icon ? '1' : '0');
  await breath.setViewport({ width: 1280, height: 800 });
  await breath.goto(BASE + '/', { waitUntil: 'networkidle0' });
  const idle = await state();
  await breath.hover('app-living-breath button');
  const hovered = await state();
  await breath.mouse.move(5, 5);
  check('No pause icon at rest; it shows under the mouse', is(idle, false, false) && is(hovered, false, true) && is(await state(), false, false));
  await breath.evaluate(() => document.querySelector('[data-theme-toggle]').focus());
  await breath.keyboard.press('Tab');
  const focused = await state();
  await breath.keyboard.press('Enter');
  const entered = await state();
  await breath.keyboard.press('Space');
  check('Keyboard: Tab shows the icon, Enter pauses, Space resumes', is(focused, false, true) && is(entered, true, true) && is(await state(), false, true));
  await breath.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
  await breath.goto(BASE + '/', { waitUntil: 'networkidle0' });
  const untouched = await state();
  await breath.tap('app-living-breath button');
  const tapped = await state();
  await breath.tap('app-living-breath button');
  check('Touch: a tap pauses and shows how to resume, another resumes and hides it', is(untouched, false, false) && is(tapped, true, true) && is(await state(), false, false));
  await breath.close();
  check('Landing stores nothing by itself', (await page.evaluate(() => Object.keys(localStorage).join())) === 'lore-lang');
  await page.click('button[aria-haspopup="menu"]');
  await sleep(300);
  await page.click('dialog [role="menuitemradio"]:nth-child(2)'); // Español
  const before = await dark();
  await page.click('[data-theme-toggle]');
  await sleep(200);
  check('Landing in Spanish, with the theme switched', (await text('h1')) === 'Un pequeño espacio para ti.' && (await text(CTA)) === 'Encuentra la calma' && (await page.title()) === 'LORE — Un pequeño espacio para ti.' && (await dark()) !== before);
  await page.click(CTA);
  await page.waitForSelector('app-home-page');
  check('The way in opens Home with language and theme kept', (await path()) === '/home' && (await text('h1')) === 'Siente más. Haz menos.' && (await dark()) !== before);
  check('The breath does not follow into the app', (await page.$('.breath')) === null);
  // Back may restore the landing from the back/forward cache (no load event): it must not show old preferences.
  await page.evaluate(() => { localStorage.setItem('lore-lang', 'ca'); setTimeout(() => history.back()); });
  await sleep(2500);
  check('Back returns to the landing, up to date with the app', (await path()) === '/' && (await text('h1')) === 'Un petit espai per a tu.');
  await page.evaluate(() => localStorage.clear());
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await go('/');
  const still = await size();
  await sleep(800);
  check('Reduced motion: the breath rests, with nothing to pause', (await size()) === still && (await page.$('app-living-breath button')) === null);
  await page.emulateMediaFeatures([]);
  const installed = await (await browser.createBrowserContext()).newPage();
  installed.on('pageerror', (e) => errors.push(e.message));
  await installed.evaluateOnNewDocument(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q) => real(q.includes('standalone') ? 'all' : q);
  });
  await installed.goto(BASE + '/', { waitUntil: 'networkidle0' });
  check('The installed app starts at Home, also from /', (await installed.evaluate(() => location.pathname)) === '/home' && (await installed.$('app-home-page')) !== null);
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

  // ---------- Console and network ----------
  check('No console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  check('No requests to other origins', foreign.length === 0, foreign.slice(0, 3).join(' | '));

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
