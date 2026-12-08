import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const SCREENSHOT_DIR =
  '/Users/george/.gemini/antigravity/scratch/teamwork/72686863-db37-4a73-8d73-d54dceb5c33d/.agents/teamwork/orchestrator/screenshots';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function resolveChromiumExecutable() {
  if (fs.existsSync(CHROME_PATH)) {
    return CHROME_PATH;
  }
  const cacheDir = path.join(process.env.HOME || '', 'Library', 'Caches', 'ms-playwright');
  if (fs.existsSync(cacheDir)) {
    const entries = fs
      .readdirSync(cacheDir)
      .filter((d) => d.startsWith('chromium-'))
      .sort()
      .reverse();
    for (const entry of entries) {
      const macArm = path.join(cacheDir, entry, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing');
      const macX64 = path.join(cacheDir, entry, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium');
      if (fs.existsSync(macArm)) return macArm;
      if (fs.existsSync(macX64)) return macX64;
    }
  }
  return undefined;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Verification failed: ${message}`);
  }
}

function attachTelemetry(page, bucket) {
  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    if (type === 'error') {
      bucket.consoleErrors.push(text);
    } else if (
      type === 'warning' &&
      /fetchPriority|Warning:|React does not recognize|Invalid DOM property|Unknown event handler/i.test(text)
    ) {
      bucket.reactWarnings.push(text);
    }
  });

  page.on('pageerror', (err) => {
    bucket.pageErrors.push(String(err));
  });

  page.on('requestfailed', (req) => {
    bucket.failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText || 'failed'})`);
  });

  page.on('response', (res) => {
    if (res.status() >= 400) {
      bucket.httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });
}

function assertCleanTelemetry(bucket, phase) {
  assert(
    bucket.consoleErrors.length === 0,
    `[${phase}] console.error detected: ${bucket.consoleErrors.join(' | ')}`,
  );
  assert(
    bucket.reactWarnings.length === 0,
    `[${phase}] React runtime warning detected: ${bucket.reactWarnings.join(' | ')}`,
  );
  assert(
    bucket.pageErrors.length === 0,
    `[${phase}] pageerror detected: ${bucket.pageErrors.join(' | ')}`,
  );
  assert(
    bucket.failedRequests.length === 0,
    `[${phase}] failed network request(s): ${bucket.failedRequests.join(' | ')}`,
  );
  assert(
    bucket.httpErrors.length === 0,
    `[${phase}] HTTP >= 400 response(s): ${bucket.httpErrors.join(' | ')}`,
  );
}

async function assertNoHorizontalOverflow(page, phase) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  assert(
    dims.scrollWidth <= dims.clientWidth,
    `[${phase}] Horizontal overflow detected: scrollWidth=${dims.scrollWidth} > clientWidth=${dims.clientWidth}`,
  );
}

async function assertNoDuplicateIds(page, phase) {
  const duplicateIds = await page.evaluate(() => {
    const counts = new Map();
    for (const el of document.querySelectorAll('[id]')) {
      const id = el.id;
      if (!id) continue;
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([id, count]) => `${id} (x${count})`);
  });
  assert(
    duplicateIds.length === 0,
    `[${phase}] Duplicate element IDs found: ${duplicateIds.join(', ')}`,
  );
}

async function assertNoRawEnumStrings(page, phase) {
  const leaked = await page.evaluate(() => {
    const text = document.body.innerText || '';
    const matches = text.match(/\b(MELEE_BRUISER|RANGED_SNIPER|SUPPORT_CONTROLLER)\b/g);
    return matches ? Array.from(new Set(matches)) : [];
  });
  assert(
    leaked.length === 0,
    `[${phase}] Raw enemy archetype enum string(s) leaked into visible page text: ${leaked.join(', ')}`,
  );
}

async function assertMinimumTouchTargets(page, phase) {
  const tooSmall = await page.evaluate(() => {
    const elements = Array.from(
      document.querySelectorAll('button, a[href], input, select'),
    );
    const violations = [];
    for (const el of elements) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (el.closest('[hidden], dialog:not([open])')) continue;
      // Skip sr-only focus-only skip link when unfocused
      if (el.classList.contains('sr-only')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.width < 24 || rect.height < 24) {
        violations.push({
          tag: el.tagName.toLowerCase(),
          text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    }
    return violations;
  });
  assert(
    tooSmall.length === 0,
    `[${phase}] Interactive control(s) below 24x24px minimum target size: ${JSON.stringify(tooSmall)}`,
  );
}

async function assertVisibleImagesLoaded(page, phase, { onlyInOrNearViewport = false } = {}) {
  // Give newly scrolled-into-view lazy images a short window to finish fetching & decoding
  await page
    .waitForFunction(
      (checkViewportOnly) => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return imgs.every((img) => {
          const rect = img.getBoundingClientRect();
          const style = window.getComputedStyle(img);
          const visible =
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            parseFloat(style.opacity) > 0 &&
            rect.width > 0 &&
            rect.height > 0;
          if (!visible) return true;
          const isLazy = img.getAttribute('loading') === 'lazy';
          const nearViewport =
            rect.top < window.innerHeight + 300 && rect.bottom > -300;
          if (checkViewportOnly && isLazy && !nearViewport) return true;
          return img.complete && img.naturalWidth > 0;
        });
      },
      onlyInOrNearViewport,
      { timeout: 5000 },
    )
    .catch(() => {});

  const imgReport = await page.evaluate((checkViewportOnly) => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs.map((img) => {
      const rect = img.getBoundingClientRect();
      const style = window.getComputedStyle(img);
      const visible =
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        parseFloat(style.opacity) > 0 &&
        rect.width > 0 &&
        rect.height > 0;
      const isLazy = img.getAttribute('loading') === 'lazy';
      const nearViewport =
        rect.top < window.innerHeight + 300 && rect.bottom > -300;
      return {
        src: img.getAttribute('src') || '',
        alt: img.getAttribute('alt') || '',
        visible,
        isLazy,
        nearViewport,
        shouldVerifyNow: visible && (!checkViewportOnly || !isLazy || nearViewport),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        fetchpriority: img.getAttribute('fetchpriority'),
      };
    });
  }, onlyInOrNearViewport);

  assert(imgReport.length > 0, `[${phase}] Expected at least one <img> on the page`);
  const broken = imgReport.filter(
    (i) => i.shouldVerifyNow && (!i.complete || i.naturalWidth <= 0),
  );
  assert(
    broken.length === 0,
    `[${phase}] Broken visible images: ${JSON.stringify(broken)}`,
  );
  return imgReport;
}

async function readHeroMouseVars(page) {
  return page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const heroSection = h1?.closest('section') || document.querySelector('section');
    const candidates = [
      heroSection,
      heroSection?.querySelector('[style*="--mouse-x"]'),
      heroSection?.querySelector('[style*="--mouse-y"]'),
      document.documentElement,
    ].filter(Boolean);

    for (const el of candidates) {
      const inlineX = el.style?.getPropertyValue('--mouse-x')?.trim();
      const inlineY = el.style?.getPropertyValue('--mouse-y')?.trim();
      const compX = window.getComputedStyle(el).getPropertyValue('--mouse-x').trim();
      const compY = window.getComputedStyle(el).getPropertyValue('--mouse-y').trim();
      const x = inlineX || compX;
      const y = inlineY || compY;
      if (x && y) {
        return { x, y };
      }
    }
    return { x: '', y: '' };
  });
}

async function parseShotReadout(previewSection) {
  const readoutLocator = previewSection.locator('text=/ROLL:\\s*\\d+d6\\s*\\|\\s*NEED:\\s*DC\\s*\\d+\\+/i').first();
  await readoutLocator.waitFor({ state: 'visible', timeout: 5000 });
  const text = (await readoutLocator.innerText()).trim();
  const match = text.match(/ROLL:\s*(\d+)d6\s*\|\s*NEED:\s*DC\s*(\d+)\+/i);
  assert(match, `Unexpected Shot Preview readout format: "${text}"`);
  return {
    raw: text,
    dice: Number(match[1]),
    dc: Number(match[2]),
  };
}

async function runDesktopVerification(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const telemetry = {
    consoleErrors: [],
    reactWarnings: [],
    pageErrors: [],
    failedRequests: [],
    httpErrors: [],
  };
  attachTelemetry(page, telemetry);

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts?.ready);

  // 1. Initial images, fetchpriority="high", and overflow check
  const imgs = await assertVisibleImagesLoaded(page, 'desktop-initial', {
    onlyInOrNearViewport: true,
  });
  const heroImgs = imgs.filter((i) => i.src.includes('hero-sydney-key-art'));
  assert(heroImgs.length > 0, 'Hero LCP image (hero-sydney-key-art) not found');
  assert(
    heroImgs.some((i) => i.fetchpriority === 'high'),
    `Hero LCP image missing lowercase fetchpriority="high" attribute: ${JSON.stringify(heroImgs)}`,
  );
  await assertNoHorizontalOverflow(page, 'desktop-initial');
  await assertNoDuplicateIds(page, 'desktop-initial');
  await assertNoRawEnumStrings(page, 'desktop-initial');

  // 2. Stealth Hero flashlight pointer tracking & Pause/Play Recon Sweep
  const h1 = page.locator('h1').first();
  const heroSection = page.locator('section').filter({ has: h1 }).first();
  const heroBox = await heroSection.boundingBox();
  assert(heroBox && heroBox.width > 300 && heroBox.height > 300, 'Hero section bounding box invalid');

  const pt1 = { x: heroBox.x + heroBox.width * 0.28, y: heroBox.y + heroBox.height * 0.35 };
  await page.mouse.move(pt1.x, pt1.y, { steps: 4 });
  await heroSection.dispatchEvent('pointermove', {
    clientX: pt1.x,
    clientY: pt1.y,
    bubbles: true,
  });
  const vars1 = await readHeroMouseVars(page);

  const pt2 = { x: heroBox.x + heroBox.width * 0.76, y: heroBox.y + heroBox.height * 0.62 };
  await page.mouse.move(pt2.x, pt2.y, { steps: 4 });
  await heroSection.dispatchEvent('pointermove', {
    clientX: pt2.x,
    clientY: pt2.y,
    bubbles: true,
  });
  const vars2 = await readHeroMouseVars(page);

  assert(
    vars1.x !== '' && vars2.x !== '' && (vars1.x !== vars2.x || vars1.y !== vars2.y),
    `Stealth Hero --mouse-x/--mouse-y did not update on pointermove (${JSON.stringify(vars1)} -> ${JSON.stringify(vars2)})`,
  );

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hero-desktop.png') });

  const reconBtn = page.getByRole('button', { name: /Pause Recon Sweep|Play Recon Sweep/i }).first();
  await reconBtn.waitFor({ state: 'visible', timeout: 5000 });
  const initialAriaPressed = await reconBtn.getAttribute('aria-pressed');
  assert(
    initialAriaPressed === null,
    `Pause/Play Recon Sweep button must NOT have aria-pressed attribute (found "${initialAriaPressed}")`,
  );
  const initialReconText = (await reconBtn.innerText()).trim();
  await reconBtn.click();
  const toggledReconText = (await reconBtn.innerText()).trim();
  assert(
    toggledReconText !== initialReconText && /Pause Recon Sweep|Play Recon Sweep/i.test(toggledReconText),
    `Recon Sweep button did not toggle label cleanly ("${initialReconText}" -> "${toggledReconText}")`,
  );
  await reconBtn.click();

  // 3. Cartridge Switcher (#cartridges)
  const cartridgesSection = page.locator('#cartridges');
  await cartridgesSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);

  const vaultTab = cartridgesSection.getByRole('tab', { name: /5E Dungeon Vault/i });
  const lumenosTab = cartridgesSection.getByRole('tab', { name: /Lumenos City/i });
  await vaultTab.click();
  await page.waitForTimeout(250);

  const vaultDiorama = cartridgesSection.locator('img[src*="vault-5e-diorama.png"]').first();
  await vaultDiorama.waitFor({ state: 'visible', timeout: 5000 });
  const vaultLoaded = await vaultDiorama.evaluate((img) => img.complete && img.naturalWidth > 0);
  assert(vaultLoaded, 'vault-5e-diorama.png did not load cleanly after switching to 5E Dungeon Vault');
  const vaultText = await cartridgesSection.innerText();
  assert(
    /Torchlit Dragon Vault|Goblin|Vault/i.test(vaultText),
    '5E Dungeon Vault encounter details did not render after tab switch',
  );
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'cartridge-vault5e.png') });

  await lumenosTab.click();
  await page.waitForTimeout(250);
  const lumenosDiorama = cartridgesSection.locator('img[src*="concept-3d-isometric-lumenos.jpg"]').first();
  await lumenosDiorama.waitFor({ state: 'visible', timeout: 5000 });
  const lumenosLoaded = await lumenosDiorama.evaluate((img) => img.complete && img.naturalWidth > 0);
  assert(lumenosLoaded, 'concept-3d-isometric-lumenos.jpg did not restore after switching back to Lumenos City');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'cartridge-lumenos.png') });

  // 4. Live Tactical Shot Preview (#tactical-preview)
  const tacticalSection = page.locator('#tactical-preview');
  await tacticalSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);

  const coverNoneBtn = tacticalSection.getByRole('button', { name: /^None\b/i }).first();
  const coverBarrierBtn = tacticalSection.getByRole('button', { name: /^Barrier Cover/i }).first();
  const coverHighBtn = tacticalSection.getByRole('button', { name: /^High Cover/i }).first();
  const rangeShortBtn = tacticalSection.getByRole('button', { name: /^Short\b/i }).first();
  const rangeMediumBtn = tacticalSection.getByRole('button', { name: /^Medium\b/i }).first();
  const rangeLongBtn = tacticalSection.getByRole('button', { name: /^Long\b/i }).first();
  const flankingBtn = tacticalSection.getByRole('button', { name: /Flanking/i }).first();

  // Normalize baseline: Cover None, Range Short
  if (await coverNoneBtn.count()) await coverNoneBtn.click();
  if (await rangeShortBtn.count()) await rangeShortBtn.click();
  const baseline = await parseShotReadout(tacticalSection);
  assert(baseline.dc === 4, `Expected baseline DC 4+ at None cover + Short range, got "${baseline.raw}"`);

  // Toggle Barrier Cover (+1 DC -> DC 5+)
  await coverBarrierBtn.click();
  const afterBarrier = await parseShotReadout(tacticalSection);
  assert(afterBarrier.dc === 5, `Expected DC 5+ with Barrier cover, got "${afterBarrier.raw}"`);

  // Toggle High Cover (+2 DC -> DC 6+)
  await coverHighBtn.click();
  const afterHigh = await parseShotReadout(tacticalSection);
  assert(afterHigh.dc === 6, `Expected DC 6+ with High cover, got "${afterHigh.raw}"`);

  // Reset cover to None, test Medium (+1 DC -> DC 5+) and Long (+2 DC -> DC 6+)
  await coverNoneBtn.click();
  await rangeMediumBtn.click();
  const afterMedium = await parseShotReadout(tacticalSection);
  assert(afterMedium.dc === 5, `Expected DC 5+ at Medium range, got "${afterMedium.raw}"`);

  await rangeLongBtn.click();
  const afterLong = await parseShotReadout(tacticalSection);
  assert(afterLong.dc === 6, `Expected DC 6+ at Long range, got "${afterLong.raw}"`);

  // Stack High Cover + Long Range -> must stay capped at DC 6+ (6s always hit)
  await coverHighBtn.click();
  const afterStacked = await parseShotReadout(tacticalSection);
  assert(
    afterStacked.dc === 6,
    `Expected DC capped at 6+ (6s always hit) when High Cover + Long Range stacked, got "${afterStacked.raw}"`,
  );

  // Toggle Flanking -> adds +1d6 to dice pool
  const diceBeforeFlank = afterStacked.dice;
  await flankingBtn.click();
  const afterFlank = await parseShotReadout(tacticalSection);
  assert(
    afterFlank.dice === diceBeforeFlank + 1,
    `Expected Flanking (+1d6) to increase dice pool from ${diceBeforeFlank}d6 to ${diceBeforeFlank + 1}d6, got "${afterFlank.raw}"`,
  );

  // Click physical d6 success button ("3") and verify deterministic Enemy AI retaliation log
  const d6ThreeBtn = tacticalSection.locator('button').filter({ hasText: /^3$/ }).first();
  await d6ThreeBtn.click();
  await page.waitForTimeout(150);

  const tacticalText = await tacticalSection.innerText();
  assert(
    /Melee Bruiser|Ranged Sniper|Iron Oath Enforcer|Goblin Skirmisher/i.test(tacticalText) &&
      /DMG|HP/i.test(tacticalText),
    'Deterministic Enemy AI retaliation log did not render after clicking physical d6 success button',
  );
  await assertNoRawEnumStrings(page, 'desktop-after-retaliation');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'tactical-preview.png') });

  // 5. Architecture & Manifesto + Footer screenshots (also triggers lazy-loaded images)
  const archSection = page.locator('#architecture');
  await archSection.scrollIntoViewIfNeeded();
  await assertVisibleImagesLoaded(page, 'desktop-architecture', {
    onlyInOrNearViewport: true,
  });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'architecture-manifesto.png') });

  const hostAudioSection = page.locator('section[aria-labelledby="host-audio-heading"]');
  if (await hostAudioSection.count()) {
    await hostAudioSection.scrollIntoViewIfNeeded();
    await assertVisibleImagesLoaded(page, 'desktop-host-audio', {
      onlyInOrNearViewport: true,
    });
  }

  const manifestoSection = page.locator('#manifesto');
  await manifestoSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);

  const footer = page.locator('footer').first();
  await footer.scrollIntoViewIfNeeded();
  await assertVisibleImagesLoaded(page, 'desktop-footer-all', {
    onlyInOrNearViewport: false,
  });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'footer.png') });

  // 6. Native <dialog> Playtest Modal
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const joinBtn = page.getByRole('button', { name: /Join Table Playtest/i }).first();
  await joinBtn.click();

  const dialog = page.locator('dialog[open]').first();
  await dialog.waitFor({ state: 'visible', timeout: 5000 });
  const isOpen = await dialog.evaluate((el) => el instanceof HTMLDialogElement && el.open === true);
  assert(isOpen, 'Playtest native <dialog> did not open with open === true');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'modal-open.png') });

  const nameInput = dialog.locator('input[autocomplete="name"], input[name*="name" i], input[type="text"]').first();
  const emailInput = dialog.locator('input[autocomplete="email"], input[type="email"]').first();
  await nameInput.fill('Commander Test');
  await emailInput.fill('commander@core6rpg.com');

  const submitBtn = dialog.locator('button[type="submit"]').first();
  await submitBtn.click();
  await page.waitForTimeout(150);

  const dialogTextAfterSubmit = await dialog.innerText();
  assert(
    /confirm|receipt|playtest|registered|reserved|thank|seat/i.test(dialogTextAfterSubmit),
    `Expected playtest confirmation receipt inside <dialog>, got: "${dialogTextAfterSubmit}"`,
  );

  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const openCountAfterEsc = await page.locator('dialog[open]').count();
  assert(openCountAfterEsc === 0, 'Playtest <dialog> did not close cleanly when pressing Escape');

  // 7. Reduced motion check
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload({ waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(page, 'desktop-reduced-motion');
  await assertVisibleImagesLoaded(page, 'desktop-reduced-motion', {
    onlyInOrNearViewport: true,
  });
  const heroHeadingVisible = await page.locator('h1').first().isVisible();
  assert(heroHeadingVisible, 'Hero heading not visible under prefers-reduced-motion: reduce');

  assertCleanTelemetry(telemetry, 'desktop');
  await context.close();
}

async function runMobileVerification(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const telemetry = {
    consoleErrors: [],
    reactWarnings: [],
    pageErrors: [],
    failedRequests: [],
    httpErrors: [],
  };
  attachTelemetry(page, telemetry);

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts?.ready);

  await assertNoHorizontalOverflow(page, 'mobile-initial');
  await assertNoDuplicateIds(page, 'mobile-initial');
  await assertNoRawEnumStrings(page, 'mobile-initial');
  await assertMinimumTouchTargets(page, 'mobile-initial');
  await assertVisibleImagesLoaded(page, 'mobile-initial', {
    onlyInOrNearViewport: true,
  });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-hero.png') });

  const tacticalSection = page.locator('#tactical-preview');
  await tacticalSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await assertNoHorizontalOverflow(page, 'mobile-tactical');

  const d6TwoBtn = tacticalSection.locator('button').filter({ hasText: /^2$/ }).first();
  await d6TwoBtn.click();
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-tactical.png') });

  // Verify modal opens and closes cleanly on mobile too
  const joinBtn = page.getByRole('button', { name: /Join Table Playtest|Join Playtest/i }).first();
  await joinBtn.scrollIntoViewIfNeeded();
  await joinBtn.click();
  const dialog = page.locator('dialog[open]').first();
  await dialog.waitFor({ state: 'visible', timeout: 5000 });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const openCountAfterEsc = await page.locator('dialog[open]').count();
  assert(openCountAfterEsc === 0, 'Mobile Playtest <dialog> did not close on Escape');

  assertCleanTelemetry(telemetry, 'mobile');
  await context.close();
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const executablePath = resolveChromiumExecutable();
  const launchOptions = executablePath ? { executablePath, headless: true } : { headless: true };
  console.log(`[redteam-verify] Target URL: ${BASE_URL}`);
  console.log(`[redteam-verify] Browser: ${executablePath || 'playwright-default'}`);

  const browser = await chromium.launch(launchOptions);
  try {
    await runDesktopVerification(browser);
    console.log('[redteam-verify] Desktop (1440x900) checks PASSED');
    await runMobileVerification(browser);
    console.log('[redteam-verify] Mobile (390x844) checks PASSED');
    console.log(`[redteam-verify] Screenshots saved to ${SCREENSHOT_DIR}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
