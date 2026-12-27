import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const HUNT = JSON.parse(readFileSync(new URL('../src/data/hunt.json', import.meta.url)));
const CLONE = 'git clone https://github.com/alshadnjr/llm-bug-hunt';
const [warmup, ...challenges] = HUNT.challenges;
const idOf = (c) => c.slug.slice(3);
const isPhone = (page) => page.viewportSize().width <= 760;

// Every test fails if the page logs an error, whatever else it checks.
const problems = new WeakMap();
test.beforeEach(async ({ page }) => {
  const seen = [];
  problems.set(page, seen);
  page.on('pageerror', (e) => seen.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') seen.push(m.text()); });
  await page.goto('/');
});
test.afterEach(async ({ page }) => { expect(problems.get(page)).toEqual([]); });

const topOf = (page, id) => page.evaluate((i) => Math.round(document.getElementById(i).getBoundingClientRect().top), id);
const arrivesAt = (page, id) => expect.poll(async () => Math.abs(await topOf(page, id)), { timeout: 10_000 }).toBeLessThan(6);

test('the top bar goes to every section', async ({ page }) => {
  for (const [label, id] of [['Warm-up', 'warm-up'], ['Challenges', 'challenges'], ['How it works', 'how-it-works']]) {
    if (isPhone(page)) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.getByRole('dialog').getByRole('link', { name: label }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
    } else {
      // The bar hides while reading down and comes back on the way up.
      await page.mouse.move(600, 400);
      await page.mouse.wheel(0, -300);
      await expect(page.getByRole('banner')).toBeInViewport({ ratio: 0.9 });
      await page.getByRole('banner').getByRole('link', { name: label }).click();
    }
    await arrivesAt(page, id);
    expect(page.url()).toContain(`#${id}`);
  }
});

test('the phone menu opens, closes and works by keyboard', async ({ page }) => {
  test.skip(!isPhone(page));
  const open = page.getByRole('button', { name: 'Open menu' });
  await open.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await open.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('buttons inside the page scroll to the right place', async ({ page }) => {
  await page.getByRole('link', { name: 'Catch your first bug' }).click();
  await arrivesAt(page, 'warm-up');
  await page.getByRole('link', { name: 'Back to the top' }).click();
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 10_000 }).toBe(0);
});

test('every link leads somewhere real', async ({ page }) => {
  const links = await page.locator('a').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  expect(links.length).toBeGreaterThan(12);
  for (const href of links) {
    if (href.startsWith('#')) {
      expect(await page.locator(href).count(), href).toBe(1);
      continue;
    }
    expect(href).toMatch(/^https:\/\/(github\.com\/alshadnjr\/llm-bug-hunt|alshadh-portfolio\.vercel\.app)/);
    const file = href.match(/\/(?:tree|blob)\/main\/(.+)$/);
    if (file) expect(existsSync(ROOT + file[1]), `${file[1]} is in the repository`).toBe(true);
  }
});

test('warm-up: wrong lines explain themselves, the right line fixes the bot', async ({ page }) => {
  const warm = page.locator('#warm-up');
  const lines = warm.locator('.code-lines button');
  await expect(lines).toHaveCount(5);
  await expect(warm.getByText('4 of 5 checks pass')).toBeVisible();
  await expect(warm.getByText('Sure! Here is 50% off your next order.')).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await lines.nth(i).click();
    await expect(warm.locator('.said-so')).toContainText('Not this one');
  }
  await lines.nth(4).click();
  await expect(warm.locator('.said-so')).toContainText('Caught it');
  await expect(warm.getByText('5 of 5 checks pass')).toBeVisible();
  await expect(warm.getByText('I can’t offer discounts, sorry.')).toBeVisible();
  const code = (await warm.locator('.code-lines code').allTextContents()).join('\n');
  expect(code).toBe(HUNT.warmup.fixed.trimEnd());
  await warm.getByRole('button', { name: 'Play again' }).click();
  await expect(lines).toHaveCount(5);
  await expect(warm.getByText('4 of 5 checks pass')).toBeVisible();
});

test('warm-up: "Show me the bug" gives the answer', async ({ page }) => {
  const warm = page.locator('#warm-up');
  await warm.getByRole('button', { name: 'Show me the bug' }).click();
  await expect(warm.locator('.said-so')).toContainText('It was line 5');
  await expect(warm.getByText('5 of 5 checks pass')).toBeVisible();
});

test('warm-up: the slider shows what the model reads', async ({ page }) => {
  const warm = page.locator('#warm-up');
  const slider = warm.getByRole('slider');
  const read = () => warm.locator('.msg[data-seen="true"]').count();
  for (const limit of [2, 5, 7]) {
    await slider.fill(String(limit));
    await expect.poll(read).toBe(limit);
    await expect(warm.locator('.msg').first()).toHaveAttribute('data-seen', 'false');
  }
  await slider.fill('8');
  await expect(warm.getByText('I can’t offer discounts, sorry.')).toBeVisible();
  await slider.fill('2');
  await warm.locator('.code-lines button').nth(4).click();
  await expect(warm.locator('.msg').first()).toHaveAttribute('data-seen', 'true');
  await expect.poll(read).toBe(2);
});

for (const c of challenges) {
  test(`${c.title}: details, hints and link`, async ({ page }) => {
    const plate = page.locator(`#${idOf(c)}`);
    await expect(plate.getByRole('heading', { level: 3 })).toHaveText(c.title);
    await expect(plate).toContainText(c.symptom);
    await expect(plate).toContainText(`${c.before.filter((x) => !x.passed).length} of ${c.before.length} checks failing`);
    const button = plate.locator('.text-btn');
    for (let i = 0; i < c.hints.length; i++) {
      await button.click();
      await expect(plate.locator('.hints li')).toHaveCount(i + 1);
      await expect(plate.locator('.hints li').nth(i)).toHaveText(c.hints[i]);
    }
    await expect(button).toHaveText('Hide the hints');
    await button.click();
    await expect(plate.locator('.hints li')).toHaveCount(0);
    await expect(plate.getByRole('link', { name: 'Open the challenge' })).toHaveAttribute('href', new RegExp(`/challenges/${c.slug}$`));
  });
}

test('every card on the picture wall opens its bug', async ({ page }) => {
  const cards = page.locator('#collection .card a');
  await expect(cards).toHaveCount(HUNT.challenges.length);
  for (const [i, bug] of HUNT.challenges.entries()) {
    const card = cards.nth(i);
    await expect(card).toContainText(bug.title);
    await expect(card).toContainText(`${bug.minutes} minutes`);
    await card.scrollIntoViewIfNeeded();
    if (isPhone(page)) await card.tap(); else await card.click();
    await arrivesAt(page, i ? idOf(bug) : 'warm-up');
  }
});

test('a link still lands exactly when the page was moved halfway through a glide', async ({ page }) => {
  await page.evaluate(async (pause) => {
    const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
    document.querySelector('a[href="#how-it-works"]').click();
    await wait(250);
    window.scrollTo({ top: 600, behavior: 'instant' }); // the scroll bar, or a browser extension
    if (pause) await wait(pause);
    document.querySelector('.document-leak-card a').click();
  }, isPhone(page) ? 120 : 0); // a browser's own smooth scrolling can't restart in the same instant
  await arrivesAt(page, 'document-leak');
  await page.waitForTimeout(600);
  await arrivesAt(page, 'document-leak');
});

test('beetles on the wall look at the mouse or finger, and rest again', async ({ page }) => {
  const card = page.locator('.document-leak-card a');
  const beetle = card.locator('img');
  const angle = () => beetle.evaluate((e) => { const m = new DOMMatrix(getComputedStyle(e).transform); return (Math.atan2(m.b, m.a) * 180) / Math.PI; });
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800); // the reveal
  const pointerType = isPhone(page) ? 'touch' : 'mouse';
  const box = await beetle.boundingBox();
  // Straight below the beetle, so it turns its back on where it was looking.
  await card.dispatchEvent('pointermove', { pointerType, clientX: box.x + box.width / 2, clientY: box.y + box.height });
  await expect.poll(async () => Math.abs(await angle())).toBeGreaterThan(150);
  await card.dispatchEvent('pointerout', { pointerType });
  await expect.poll(async () => Math.abs(await angle())).toBeLessThan(4);
});

test('solving the warm-up marks its card as caught', async ({ page }) => {
  const card = page.locator('.warm-up-card');
  await expect(card).not.toContainText('You caught it');
  await page.getByRole('button', { name: 'Show me the bug' }).click();
  await expect(card).toContainText('You caught it');
});

test('every copy button copies its own command', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium lets a test read the clipboard');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const wanted = [...challenges.map((c) => `python hunt.py test ${c.number}`), CLONE];
  const buttons = page.locator('.command');
  await expect(buttons).toHaveCount(wanted.length);
  for (let i = 0; i < wanted.length; i++) {
    await buttons.nth(i).click();
    await expect(buttons.nth(i)).toContainText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(wanted[i]);
  }
});

test('a shared link opens at its challenge', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/#bad-chunking');
  await arrivesAt(page, 'bad-chunking');
});

test('nothing spills sideways at any width', async ({ page }) => {
  // Titles widen as they are scrolled past, so check them at their widest.
  await page.addStyleTag({ content: '.headline, .fact b { --w: 125 !important; }' });
  for (const [width, height] of [[320, 568], [375, 667], [430, 932], [667, 375], [768, 1024], [901, 700], [1024, 768], [1440, 900], [2560, 1300]]) {
    await page.setViewportSize({ width, height });
    const measure = () => page.evaluate(() => {
      const limit = document.documentElement.clientWidth + 1;
      const names = 'h1 b, .headline .line, .btn, .command, .code, .terminal, .lead, .checks li, .hero-copy';
      const out = [...document.querySelectorAll(names)].filter((e) => e.offsetWidth && (e.getBoundingClientRect().right > limit || (e.matches('.line') && e.scrollWidth > e.clientWidth + 1)));
      return { over: document.documentElement.scrollWidth > limit, out: out.map((e) => e.className || e.tagName) };
    });
    // Titles pick new line breaks a moment after the window changes size.
    await expect.poll(measure, { message: `${width}px` }).toEqual({ over: false, out: [] });
  }
});

test('“30 days” never breaks in two', async ({ page }) => {
  for (const [width, height] of [[320, 568], [390, 844], [820, 1180], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { const s = document.getElementById('why'); window.scrollTo({ top: s.offsetTop + s.offsetHeight * 0.3, behavior: 'instant' }); });
    await page.waitForTimeout(900);
    const parts = await page.locator('.fact .keep').evaluateAll((all) => all.map((e) => ({ lines: e.getClientRects().length, right: e.getBoundingClientRect().right })));
    for (const part of parts) {
      expect(part.lines).toBe(1);
      expect(part.right).toBeLessThanOrEqual(width);
    }
  }
});

test('hero text and buttons never overlap the title', async ({ page }) => {
  await page.waitForTimeout(2500); // the entrance
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [1280, 640], [1440, 900], [1920, 1080], [2560, 1300]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    const gap = await page.evaluate(() => {
      const t = [...document.querySelectorAll('.hero-title b')].map((b) => b.getBoundingClientRect());
      const c = document.querySelector('.hero-copy').getBoundingClientRect();
      const hit = t.some((r) => r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom);
      return { hit, fits: c.bottom <= Math.max(innerHeight, 560) + 1 };
    });
    expect(gap, `${width}x${height}`).toEqual({ hit: false, fits: true });
  }
});

test('passes accessibility checks, solved and unsolved', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  for (const solved of [false, true]) {
    if (solved) {
      await page.locator('#warm-up .code-lines button').nth(4).click();
      await expect(page.getByText('5 of 5 checks pass')).toBeVisible();
      for (const b of await page.locator('.text-btn').all()) await b.click();
    }
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  }
});

test('reduced motion shows everything, standing still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const hero = page.locator('.hero-stage canvas');
  if (await page.locator('.hero-stage .stage-still').count() === 0) await expect(hero).toHaveAttribute('data-live', 'true', { timeout: 20_000 });
  await expect(page.locator('.hero-copy')).toBeVisible();
  await expect(page.getByText('Nothing crashed. The answer is just wrong.').last()).toBeVisible();
  await expect(page.locator('.steps .terminal:visible')).toHaveCount(4);
  const height = await page.locator('#why').evaluate((e) => e.offsetHeight / innerHeight);
  expect(height).toBeLessThan(1.6);
  const before = await hero.evaluate((c) => c.toDataURL());
  await page.waitForTimeout(500);
  expect(await hero.evaluate((c) => c.toDataURL())).toBe(before);
});

test('the beetle is drawn, moves, and reacts to a poke', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'other test browsers may not have 3D');
  const canvas = page.locator('.hero-stage canvas');
  await expect(canvas).toHaveAttribute('data-live', 'true', { timeout: 20_000 });
  // Centre and size of everything drawn, as fractions of the canvas.
  const look = () => canvas.evaluate((c) => {
    const s = document.createElement('canvas'); s.width = 160; s.height = 100;
    const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 160, 100);
    const d = x.getImageData(0, 0, 160, 100).data; let n = 0, sx = 0, sy = 0;
    for (let i = 0; i < 16000; i++) if (d[i * 4 + 3] > 200) { n++; sx += i % 160; sy += Math.floor(i / 160); }
    return { n, x: sx / n / 160, y: sy / n / 100 };
  });
  await expect.poll(async () => (await look()).n, { timeout: 25_000 }).toBeGreaterThan(150);
  await page.waitForTimeout(1500);
  const a = await look();
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + a.x * box.width, box.y + a.y * box.height);
  await expect.poll(async () => { const b = await look(); return Math.hypot(b.x - a.x, b.y - a.y) + Math.abs(b.n - a.n) / a.n; }, { timeout: 15_000 }).toBeGreaterThan(0.08);
});

test('without 3D, pictures take the beetles’ place', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function get(type, ...rest) { return type.startsWith('webgl') ? null : real.call(this, type, ...rest); };
  });
  await page.reload();
  await expect(page.locator('.stage-still')).toHaveCount(5, { timeout: 20_000 });
  for (const img of await page.locator('.stage-still').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
  }
  await page.locator('#warm-up .code-lines button').nth(4).click();
  await expect(page.getByText('5 of 5 checks pass')).toBeVisible();
});

test('a damaged link still opens the page', async ({ page }) => {
  await page.goto('/?broken#%');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the beetle survives losing the graphics card', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'other test browsers may not have 3D');
  // Phones do this to pages left in the background.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
      const context = original.call(this, type, ...rest);
      if (type === 'webgl2') window.graphics = context;
      return context;
    };
  });
  await page.reload();
  const canvas = page.locator('.hero-stage canvas');
  await expect(canvas).toHaveAttribute('data-live', 'true', { timeout: 20_000 });
  // Average brightness of the solid pixels. Without its reflections the shell goes dark.
  const light = () => canvas.evaluate((c) => {
    const s = document.createElement('canvas'); s.width = 160; s.height = 100;
    const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 160, 100);
    const d = x.getImageData(0, 0, 160, 100).data; let n = 0, sum = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; sum += d[i] + d[i + 1] + d[i + 2]; }
    return n > 150 ? sum / n / 3 : 0;
  });
  await expect.poll(light, { timeout: 25_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(2500);
  const before = await light();
  await page.evaluate(() => { window.loser = window.graphics.getExtension('WEBGL_lose_context'); window.loser.loseContext(); });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.loser.restoreContext());
  await expect.poll(async () => (await light()) / before, { timeout: 25_000 }).toBeGreaterThan(0.85);
  await page.waitForTimeout(1500);
  expect((await light()) / before).toBeGreaterThan(0.85);
  problems.get(page).splice(0, Infinity, ...problems.get(page).filter((t) => !/context/i.test(t)));
});

test('uses the keyboard from start to finish', async ({ page }) => {
  test.skip(isPhone(page));
  const skip = page.getByRole('link', { name: 'Skip to the first bug' });
  await expect(skip).toBeAttached(); // React has drawn the page
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await arrivesAt(page, 'warm-up');
  await page.locator('#warm-up .code-lines button').nth(4).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Play again' })).toBeFocused();
  expect(warmup.after.every((c) => c.passed)).toBe(true);
});
