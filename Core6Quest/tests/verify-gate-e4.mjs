import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const ARTIFACT_DIR = '/Users/george/.gemini/antigravity/brain/bec84f36-4516-49a8-9d9d-77f4475885a4';
const LIVE_URL = 'https://quest.core6rpg.com';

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

async function verifyViewport(browser, name, viewport, saveScreenshotPath) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon')) {
      httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  const resp = await page.goto(LIVE_URL, { waitUntil: 'networkidle', timeout: 30000 });
  assert.ok(resp && resp.status() === 200, `[${name}] Expected HTTP 200 from ${LIVE_URL}, got ${resp?.status()}`);
  assert.ok(page.url().startsWith('https://'), `[${name}] Expected HTTPS URL`);

  // Scroll each image into view to trigger lazy loading cleanly and wait for decode
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img'));
    for (const img of imgs) {
      img.scrollIntoView({ behavior: 'instant', block: 'center' });
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(
    () => Array.from(document.querySelectorAll('img')).every((i) => i.complete && i.naturalWidth > 0),
    { timeout: 12000 }
  );

  const imgStats = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const broken = imgs
      .filter((i) => !i.complete || i.naturalWidth === 0)
      .map((i) => i.getAttribute('src'));
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    return { total: imgs.length, broken, overflow };
  });

  assert.equal(imgStats.broken.length, 0, `[${name}] Broken images: ${imgStats.broken.join(', ')}`);
  assert.equal(imgStats.overflow, false, `[${name}] Horizontal overflow detected`);

  if (saveScreenshotPath) {
    await page.screenshot({ path: saveScreenshotPath });
  }

  assert.equal(consoleErrors.length, 0, `[${name}] Console errors: ${consoleErrors.join(' | ')}`);
  assert.equal(pageErrors.length, 0, `[${name}] Page errors: ${pageErrors.join(' | ')}`);
  assert.equal(httpErrors.length, 0, `[${name}] HTTP errors: ${httpErrors.join(' | ')}`);

  await context.close();
  console.log(`[Gate E4] ${name} PASS (${imgStats.total} images loaded, 0 overflow, 0 errors)`);
}

async function main() {
  const executablePath = findCachedChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  try {
    await verifyViewport(
      browser,
      'Desktop 1440x900',
      { width: 1440, height: 900 },
      path.join(ARTIFACT_DIR, 'gate_e4_quest_core6rpg_live.png')
    );
    await verifyViewport(browser, 'Mobile 390x844', { width: 390, height: 844 }, null);
    console.log('GATE E4 LIVE DOMAIN VERIFICATION PASSED!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[Gate E4 FAILED]', err);
  process.exit(1);
});
