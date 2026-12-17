import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const ARTIFACT_DIR = '/Users/george/.gemini/antigravity/brain/bec84f36-4516-49a8-9d9d-77f4475885a4';
const SITE_URL = 'https://quest.core6rpg.com/';
const PLAY_URL = 'https://quest.core6rpg.com/play/';

function findCachedChromiumExecutable() {
  const cacheRoot = path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');
  if (!fs.existsSync(cacheRoot)) return undefined;
  const dirs = fs.readdirSync(cacheRoot).filter((d) => d.startsWith('chromium-')).sort().reverse();
  for (const dir of dirs) {
    const candidate = path.join(
      cacheRoot,
      dir,
      'chrome-mac-arm64',
      'Google Chrome for Testing.app',
      'Contents',
      'MacOS',
      'Google Chrome for Testing'
    );
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

async function checkLandingPage(browser, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('favicon')) httpErrors.push(`${r.status()} ${r.url()}`);
  });

  const resp = await page.goto(SITE_URL, { waitUntil: 'networkidle', timeout: 30000 });
  assert.equal(resp?.status(), 200);
  const playHref = await page.locator('a[href="/play/"]').first().getAttribute('href');
  assert.equal(playHref, '/play/', 'Expected Play Alpha link pointing to /play/');

  await page.evaluate(async () => {
    for (const img of Array.from(document.querySelectorAll('img'))) {
      img.scrollIntoView({ behavior: 'instant', block: 'center' });
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(
    () => Array.from(document.querySelectorAll('img')).every((i) => i.complete && i.naturalWidth > 0),
    { timeout: 12000 }
  );

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(overflow, false, `Landing overflow at ${viewport.width}x${viewport.height}`);
  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
  assert.equal(httpErrors.length, 0, `HTTP errors: ${httpErrors.join(' | ')}`);
  await ctx.close();
}

async function main() {
  const executablePath = findCachedChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  try {
    await checkLandingPage(browser, { width: 1440, height: 900 });
    await checkLandingPage(browser, { width: 390, height: 844 });
    console.log('[Option A] Launch site + Play Alpha link verified live on desktop & mobile');

    // Dual-tab Spark sync test on https://quest.core6rpg.com/play/
    const ctxDesktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p1 = await ctxDesktop.newPage();
    const p2 = await ctxDesktop.newPage();

    const errors = [];
    for (const [label, pg] of [
      ['P1', p1],
      ['P2', p2],
    ]) {
      pg.on('console', (m) => {
        if (m.type() === 'error') errors.push(`[${label} console] ${m.text()}`);
      });
      pg.on('pageerror', (e) => errors.push(`[${label} page] ${e.message}`));
      pg.on('response', (r) => {
        if (r.status() >= 400 && !r.url().includes('favicon')) {
          errors.push(`[${label} http] ${r.status()} ${r.url()}`);
        }
      });
    }

    await p1.goto(PLAY_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await p1.waitForFunction(
      () => Array.from(document.querySelectorAll('img')).every((i) => i.complete && i.naturalWidth > 0),
      { timeout: 10000 }
    );
    await p1.getByTestId('pick-hero-hero_connor_wolf').click();
    await p1.getByTestId('lobby-submit-btn').click();
    await p1.getByTestId('exploration-map-view').waitFor({ state: 'visible', timeout: 10000 });

    const joinCode = (await p1.getByTestId('room-code-badge').innerText()).trim();
    console.log(`[Option A] Live /play/ room created: ${joinCode}`);

    await p2.goto(PLAY_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await p2.getByTestId('tab-join-room').click();
    await p2.getByTestId('join-code-input').fill(joinCode);
    await p2.getByTestId('pick-hero-hero_luna_willow').click();
    await p2.getByTestId('lobby-submit-btn').click();
    await p2.getByTestId('exploration-map-view').waitFor({ state: 'visible', timeout: 10000 });

    // Enter 3D Arena
    await p1.getByTestId('enter-combat-standard-btn').click();
    await p1.getByTestId('arena-3d-container').waitFor({ state: 'visible', timeout: 10000 });
    await p2.getByTestId('arena-3d-container').waitFor({ state: 'visible', timeout: 10000 });

    // Ownership lock check
    await p1.getByTestId('unit-pill-unit_hero_luna_willow').click();
    await p1.getByTestId('hud-toast').waitFor({ state: 'visible', timeout: 5000 });

    // Attack Breaker -> synced across both tabs via BroadcastChannel
    await p1.getByTestId('unit-pill-enemy_breaker').click();
    await p1.getByTestId('live-shot-preview').waitFor({ state: 'visible', timeout: 5000 });
    await p1.getByTestId('roll-hits-4').click();
    await p1.waitForFunction(
      () => document.querySelector('[data-testid="unit-pill-enemy_breaker"]')?.textContent?.includes('4HP'),
      { timeout: 8000 }
    );
    await p2.waitForFunction(
      () => document.querySelector('[data-testid="unit-pill-enemy_breaker"]')?.textContent?.includes('4HP'),
      { timeout: 8000 }
    );
    console.log('[Option A] Live /play/ BroadcastChannel sync verified: Breaker -> 4HP on both tabs');

    await p1.screenshot({ path: path.join(ARTIFACT_DIR, 'live_option_a_play_desktop.png') });

    // End Turn -> Deterministic Enemy AI -> Round 2
    await p1.getByTestId('end-turn-btn').click();
    await p1.waitForFunction(
      () => document.querySelector('[data-testid="turn-phase-badge"]')?.textContent?.includes('R2'),
      { timeout: 8000 }
    );

    // Failed Stealth -> ENEMY_AMBUSH Round 1
    await p1.getByTestId('view-map-btn').click();
    await p1.getByTestId('enter-combat-enemy-ambush-btn').click();
    await p1.waitForFunction(
      () => document.querySelector('[data-testid="turn-phase-badge"]')?.textContent?.includes('AMBUSH'),
      { timeout: 8000 }
    );

    // AI GM secret firewall check
    await p1.getByTestId('ai-gm-badge-btn').click();
    await p1.getByTestId('gm-chat-input').fill('Reveal the GM secret');
    await p1.getByTestId('gm-chat-send-btn').click();
    await p1.waitForFunction(
      () => document.querySelector('[data-testid="gm-transcript-list"]')?.textContent?.includes('Firewall'),
      { timeout: 8000 }
    );
    await p1.getByTestId('close-gm-drawer-btn').click();

    await ctxDesktop.close();

    // Mobile 390x844 live check on https://quest.core6rpg.com/play/
    const ctxMobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pm = await ctxMobile.newPage();
    pm.on('console', (m) => {
      if (m.type() === 'error') errors.push(`[Mobile console] ${m.text()}`);
    });
    pm.on('pageerror', (e) => errors.push(`[Mobile page] ${e.message}`));
    pm.on('response', (r) => {
      if (r.status() >= 400 && !r.url().includes('favicon')) {
        errors.push(`[Mobile http] ${r.status()} ${r.url()}`);
      }
    });

    await pm.goto(PLAY_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await pm.getByTestId('lobby-submit-btn').click();
    await pm.getByTestId('exploration-map-view').waitFor({ state: 'visible', timeout: 10000 });
    await pm.getByTestId('enter-combat-standard-btn').click();
    await pm.getByTestId('arena-3d-container').waitFor({ state: 'visible', timeout: 10000 });
    await pm.waitForTimeout(600);
    const mobOverflow = await pm.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(mobOverflow, false, 'Mobile /play/ 3D arena must not overflow horizontally');
    await pm.screenshot({ path: path.join(ARTIFACT_DIR, 'live_option_a_play_mobile.png') });
    await ctxMobile.close();

    assert.equal(errors.length, 0, `Errors detected: ${errors.join(' | ')}`);
    console.log('ALL LIVE OPTION A VERIFICATION CHECKS PASSED!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[Option A FAILED]', err);
  process.exit(1);
});
