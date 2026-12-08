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

    // Verify Pass 1 & H3 HUD layout fixes on 390px phone portrait: no right clipping, no X-Ray, Headlamp + Atlas present
    const sizeSlider = page.getByRole('slider', { name: 'Omnibus size' });
    const lampBtn = page.getByRole('button', { name: 'Toggle bus headlamp' });
    const atlasBtn = page.getByRole('button', { name: 'Open Body Atlas' });
    const camBtn = page.getByRole('button', { name: 'Toggle camera view' });
    await expect(page.getByRole('button', { name: 'Open X-Ray overlay' })).toHaveCount(0);
    await expect(lampBtn).toBeVisible();
    await expect(atlasBtn).toBeVisible();
    await expect(camBtn).toBeVisible();
    await lampBtn.click();
    await lampBtn.click();

    const sizeBox = await sizeSlider.boundingBox();
    const atlasBox = await atlasBtn.boundingBox();
    const camBox = await camBtn.boundingBox();
    expect(sizeBox).not.toBeNull();
    expect(atlasBox).not.toBeNull();
    expect(camBox).not.toBeNull();
    if (sizeBox && atlasBox && camBox) {
      expect(camBox.x + camBox.width).toBeLessThanOrEqual(390);
      expect(atlasBox.y + atlasBox.height).toBeLessThanOrEqual(sizeBox.y);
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

    // Open Pause → Game Settings → verify UI Size slider & Version/Changelog
    await page.getByRole('button', { name: 'Pause menu' }).click();
    await page.getByRole('button', { name: 'Settings' }).click();
    const uiSlider = page.getByRole('slider', { name: 'UI Size' });
    await expect(uiSlider).toBeVisible();
    await expect(page.getByText(/Wanderpaw Omnibus v0\./)).toBeVisible();
    await uiSlider.fill('0.85');
    await uiSlider.fill('1');

    // Close Settings, then verify Unified Atlas discovery-gated Instant Teleport → Debug Unlock → Esophagus scan
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(uiSlider).toBeHidden();

    // Verify phone landscape (844x390) layout
    await page.setViewportSize({ width: 844, height: 390 });
    await atlasBtn.click();
    await expect(page.getByText(/Anatomical Parts/)).toBeVisible();
    await page.getByRole('button', { name: 'Instant Teleport' }).click();
    await expect(page.getByRole('button', { name: 'Esophagus', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: 'Close Body Atlas' }).click();

    // Verify Guided Tours Jump button stays hidden until Debug Unlock is enabled
    await atlasBtn.click();
    await page.getByRole('button', { name: 'Guided Tours' }).click();
    await expect(page.getByRole('button', { name: 'Jump', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Close Body Atlas' }).click();

    // Enable Debug Unlock in Settings via the "Are you sure?" confirmation modal
    await page.getByRole('button', { name: 'Pause menu' }).click();
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('switch', { name: /Unlock All Teleports/ }).click();
    await expect(page.getByText('Are you sure?')).toBeVisible();
    await page.getByRole('button', { name: 'Yes, Enable Debug' }).click();
    await page.getByRole('button', { name: 'Done' }).click();

    // Now Guided Tours Jump is unlocked, and Instant Teleport to Esophagus succeeds inside Map & Parts
    await atlasBtn.click();
    await expect(page.getByRole('button', { name: 'Jump', exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Map & Parts' }).click();
    await page.getByRole('button', { name: 'Instant Teleport' }).click();
    await expect(page.getByRole('button', { name: 'Esophagus', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Reproductive Tract', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bloodstream (Vascular System)', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Esophagus', exact: true }).click();

    await expect(page.getByText(/esophagus · cafeteria/i)).toBeVisible({ timeout: 10_000 });
    const speedSlider = page.getByRole('slider', { name: 'Flight speed' });
    await expect.poll(async () => Number(await speedSlider.inputValue())).toBeGreaterThanOrEqual(0.95);

    // Verify centered AAA subtitle / Comms pill never overlaps the movement joystick on phone landscape
    await page.waitForTimeout(1000);
    const joyBox = await page.locator('.wp-hud-joystick').boundingBox();
    const dlgBox = await page.locator('.wp-dialogue-wrap').boundingBox();
    expect(joyBox).not.toBeNull();
    expect(dlgBox).not.toBeNull();
    if (joyBox && dlgBox) {
      const overlapsJoyX = dlgBox.x < joyBox.x + joyBox.width && dlgBox.x + dlgBox.width > joyBox.x;
      const overlapsJoyY = dlgBox.y < joyBox.y + joyBox.height && dlgBox.y + dlgBox.height > joyBox.y;
      expect(overlapsJoyX && overlapsJoyY).toBe(false);
    }

    // Scan inside Esophagus (collider BVH built)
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

    // Autopilot check: launch Autopilot to Stomach via Atlas, toggle 1st/3rd person + free-look drag + re-center + stop
    await atlasBtn.click();
    await page.getByRole('button', { name: 'Autopilot Flight' }).click();
    await page.getByRole('button', { name: 'Stomach', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Cancel autopilot' })).toBeVisible({ timeout: 5000 });

    await camBtn.click(); // switch to 1st person while autopilot is active
    await page.mouse.move(280, 420);
    await page.mouse.down();
    await page.mouse.move(320, 320, { steps: 4 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Re-center camera' }).click();
    await page.getByRole('button', { name: 'Cancel autopilot' }).click();
    await expect(page.getByRole('button', { name: 'Cancel autopilot' })).toBeHidden({ timeout: 5000 });

    // Verify Photo Mode opens cleanly, exposes FOV/Snap controls, and exits back to flight HUD
    await page.getByRole('button', { name: 'Open Photo Mode' }).click();
    await expect(page.getByRole('region', { name: 'Photo Mode controls' })).toBeVisible();
    await page.getByRole('button', { name: 'Exit Photo Mode' }).click();
    await expect(page.getByRole('button', { name: 'Scan target' })).toBeVisible();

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
