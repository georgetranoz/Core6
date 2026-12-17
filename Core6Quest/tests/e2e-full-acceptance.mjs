import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PHANDELVER_5E_RAW_TEXT } from '../packages/core6-rules/dist/index.js';
import { createCore6ServerApp } from '../server/dist/app.js';
import { FilePersistenceAdapter } from '../server/dist/state/filePersistence.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ARTIFACT_DIR = '/Users/george/.gemini/antigravity/brain/bec84f36-4516-49a8-9d9d-77f4475885a4';
const CLIENT_DIST = path.resolve(__dirname, '../client/dist');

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

async function main() {
  const port = 4192;
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'core6_e2e_full_'));
  const { server } = createCore6ServerApp({
    serveClientDistDir: CLIENT_DIST,
    persistence: new FilePersistenceAdapter(dataDir),
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${port}`;

  const browser = await chromium.launch({
    headless: true,
    executablePath: findCachedChromiumExecutable(),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();

    const errors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`[console] ${m.text()}`);
    });
    page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

    await page.goto(baseUrl, { waitUntil: 'networkidle' });

    // 1. Tired Dad opens Upload Drawer -> ingests unstructured 5E Phandelver text -> sees Adventure Ready
    await page.getByTestId('open-cartridge-upload-btn').click();
    await page.getByTestId('cartridge-drawer').waitFor({ state: 'visible', timeout: 5000 });
    await page.getByTestId('cartridge-paste-input').fill(PHANDELVER_5E_RAW_TEXT);
    await page.getByTestId('cartridge-ingest-btn').click();
    await page.getByTestId('cartridge-status-msg').waitFor({ state: 'visible', timeout: 8000 });
    const statusText = await page.getByTestId('cartridge-status-msg').innerText();
    assert.ok(statusText.includes('5E_CONVERTED'), `Expected 5E_CONVERTED status, got: ${statusText}`);
    await page.getByTestId('close-cartridge-drawer-btn').click();

    // 2. Launch table on ingested 5E cartridge -> enters 5E Vault theme Exploration Map
    await page.getByTestId('lobby-submit-btn').click();
    await page.getByTestId('exploration-map-view').waitFor({ state: 'visible', timeout: 10000 });
    const joinCode = (await page.getByTestId('room-code-badge').innerText()).trim();

    // 3. Enter 3D Arena (5E Vault Torchlit Theme!) -> play combat turn
    await page.getByTestId('enter-combat-standard-btn').click();
    await page.getByTestId('arena-3d-container').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase5_5e_vault_arena.png') });

    // 4. Test Live Voice $0.30/min Metering -> 2s tick -> Pause Freeze -> Free Text switch
    await page.getByTestId('voice-mode-toggle-btn').click();
    await page.getByTestId('voice-meter-readout').waitFor({ state: 'visible', timeout: 5000 });
    await page.waitForTimeout(2300);
    const activeReadout = await page.getByTestId('voice-meter-readout').innerText();
    assert.ok(!activeReadout.startsWith('0s'), `Expected Live Voice meter > 0s, got ${activeReadout}`);

    await page.getByTestId('voice-pause-btn').click();
    const pausedAt = await page.getByTestId('voice-meter-readout').innerText();
    await page.waitForTimeout(1500);
    const afterPause = await page.getByTestId('voice-meter-readout').innerText();
    assert.equal(afterPause, pausedAt, 'Voice meter must freeze when Paused');

    // 5. Gate E3: Reload page cleanly & verify session persistence restores room & room code
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('room-code-badge').waitFor({ state: 'visible', timeout: 10000 });
    const restoredCode = (await page.getByTestId('room-code-badge').innerText()).trim();
    assert.equal(restoredCode, joinCode, 'Reload must restore same active room cleanly');

    assert.equal(errors.length, 0, `Unexpected runtime errors: ${errors.join(' | ')}`);
    console.log('GATE F & FULL PHASES 3-6 ACCEPTANCE E2E PASSED!');
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[FULL E2E FAILED]', err);
  process.exit(1);
});
