import { expect, test } from '@playwright/test';

test.describe('Wanderpaw Omnibus phone smoke & PWA offline check', () => {
  test('phone flow: menu → Linda → Cafeteria → HUD bounds → Esophagus teleport + scan', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');

    // Main menu → Play / Skip Intro → Linda → Cafeteria → Launch Tour
    await page.getByRole('button', { name: /Play|Board Omnibus/ }).click();
    const skipBtn = page.getByRole('button', { name: 'Skip' });
    if (await skipBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await skipBtn.click();
    }
    await page.getByRole('button', { name: 'Explore Linda' }).click();
    await page.getByRole('button', { name: 'Launch Tour' }).first().click();

    // Exploration HUD visible at 390×844
    const scanBtn = page.getByRole('button', { name: 'Scan target' });
    await expect(scanBtn).toBeVisible({ timeout: 20_000 });

    // Verify Pass 1 & H3 HUD layout fixes on 390px phone portrait: no right clipping and no overlap with Size slider
    const sizeSlider = page.getByRole('slider', { name: 'Omnibus size' });
    const xrayBtn = page.getByRole('button', { name: 'Open X-Ray overlay' });
    const camBtn = page.getByRole('button', { name: 'Toggle camera view' });
    await expect(xrayBtn).toBeVisible();
    await expect(camBtn).toBeVisible();

    const sizeBox = await sizeSlider.boundingBox();
    const xrayBox = await xrayBtn.boundingBox();
    const camBox = await camBtn.boundingBox();
    expect(sizeBox).not.toBeNull();
    expect(xrayBox).not.toBeNull();
    expect(camBox).not.toBeNull();
    if (sizeBox && xrayBox && camBox) {
      expect(camBox.x + camBox.width).toBeLessThanOrEqual(390);
      expect(xrayBox.y + xrayBox.height).toBeLessThanOrEqual(sizeBox.y);
    }

    // Brief flight + Hide UI toggle/restore + exterior scan
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(300);
    await page.keyboard.up('KeyW');

    const hideBtn = page.getByRole('button', { name: /Hide UI/ });
    await expect(hideBtn).toBeVisible();
    await hideBtn.click();
    await expect(page.getByRole('button', { name: /Show UI/ })).toBeVisible();
    await expect(scanBtn).toBeHidden();
    await page.getByRole('button', { name: /Show UI/ }).click();
    await expect(scanBtn).toBeVisible();

    await scanBtn.click();

    // Open Pause → Game Settings → verify UI Size slider works & closes cleanly
    await page.getByRole('button', { name: 'Pause menu' }).click();
    await page.getByRole('button', { name: 'Settings' }).click();
    const uiSlider = page.getByRole('slider', { name: 'UI Size' });
    await expect(uiSlider).toBeVisible();
    await uiSlider.fill('0.85');
    await uiSlider.fill('1');
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(uiSlider).toBeHidden();

    // Verify phone landscape (844x390) layout: ScanCard/miss stays within viewport and never overlaps Comms
    await page.setViewportSize({ width: 844, height: 390 });
    await page.getByRole('button', { name: 'Open Teleport Map' }).click();
    await expect(page.getByRole('button', { name: /Reproductive Tract/ })).toBeVisible();
    await page.getByRole('button', { name: 'Esophagus' }).click();

    await expect(page.getByText(/esophagus · cafeteria/i)).toBeVisible({ timeout: 10_000 });
    const speedSlider = page.getByRole('slider', { name: 'Flight speed' });
    await expect.poll(async () => Number(await speedSlider.inputValue())).toBeGreaterThanOrEqual(0.95);

    // Scan inside Esophagus (wait briefly so GLB loads and collider BVH builds)
    await page.waitForTimeout(1000);
    await scanBtn.click();
    const scanOrMiss = page.locator('.wp-scan-card-wrap, .wp-scan-miss-pill');
    await expect(scanOrMiss).toBeVisible({ timeout: 5000 });
    if (await page.locator('.wp-scan-card-wrap').isVisible()) {
      await expect(page.locator('.wp-dialogue-wrap')).toBeHidden();
    }
    const scanBox = await scanOrMiss.boundingBox();
    const dialogueBox = await page.locator('.wp-dialogue-wrap').boundingBox().catch(() => null);
    expect(scanBox).not.toBeNull();
    if (scanBox) {
      expect(scanBox.x).toBeGreaterThanOrEqual(0);
      expect(scanBox.x + scanBox.width).toBeLessThanOrEqual(844);
      expect(scanBox.y + scanBox.height).toBeLessThanOrEqual(390);
      if (dialogueBox) {
        const overlapsX = dialogueBox.x < scanBox.x + scanBox.width && dialogueBox.x + dialogueBox.width > scanBox.x;
        const overlapsY = dialogueBox.y < scanBox.y + scanBox.height && dialogueBox.y + dialogueBox.height > scanBox.y;
        expect(overlapsX && overlapsY).toBe(false);
      }
    }

    // Dismiss scan card if open so Comms returns, then restore portrait for Autopilot test
    const dismissBtn = page.getByRole('button', { name: 'Dismiss scan card' });
    if (await dismissBtn.isVisible().catch(() => false)) await dismissBtn.click();
    await page.setViewportSize({ width: 390, height: 844 });

    // Autopilot check: launch Autopilot to Stomach, toggle 1st/3rd person + free-look drag + re-center + stop
    await page.getByRole('button', { name: 'Open Teleport Map' }).click();
    await page.getByRole('button', { name: 'Autopilot Flight' }).click();
    await page.getByRole('button', { name: 'Stomach' }).click();
    await expect(page.getByRole('button', { name: 'Cancel autopilot' })).toBeVisible({ timeout: 5000 });

    await camBtn.click(); // switch to 1st person while autopilot is active
    await page.mouse.move(280, 420);
    await page.mouse.down();
    await page.mouse.move(320, 320, { steps: 4 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Re-center camera' }).click();
    await page.getByRole('button', { name: 'Cancel autopilot' }).click();
    await expect(page.getByRole('button', { name: 'Cancel autopilot' })).toBeHidden({ timeout: 5000 });

    expect(errors).toEqual([]);
  });

  test('PWA manifest & offline reload serve cached app shell', async ({ page, context }) => {
    await page.goto('/');
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifest = (await manifestRes.json()) as {
      name?: string;
      icons?: Array<{ src: string; sizes?: string; type?: string; purpose?: string }>;
    };
    expect(manifest.name).toBe('Wanderpaw Omnibus');
    expect(manifest.icons?.some((i) => i.sizes === '192x192' && i.type === 'image/png')).toBe(true);
    expect(manifest.icons?.some((i) => i.sizes === '512x512' && i.type === 'image/png')).toBe(true);
    for (const icon of manifest.icons ?? []) {
      const iconRes = await page.request.get(`/${icon.src.replace(/^\.\//, '')}`);
      expect(iconRes.ok()).toBe(true);
    }

    // Wait for VitePWA service worker activation & precache before toggling offline.
    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swReady).toBe(true);

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Wanderpaw/i })).toBeVisible({ timeout: 10_000 });
    await context.setOffline(false);
  });
});
