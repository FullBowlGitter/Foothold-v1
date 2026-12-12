import { test, expect } from '@playwright/test';

const SAFE_AREAS = {
  'iphone-17-landscape': { top: 20, right: 62, bottom: 20, left: 62 },
  'iphone-17-portrait': { top: 62, right: 0, bottom: 34, left: 0 },
  'ipad-air-2024-11-landscape': { top: 24, right: 0, bottom: 20, left: 0 },
  'ipad-air-2024-11-portrait': { top: 24, right: 0, bottom: 20, left: 0 },
  'ipad-air-2024-13-landscape': { top: 24, right: 0, bottom: 20, left: 0 },
};

test('visual art gallery renders all registered content', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone-17-landscape');
  await page.goto('/tests/art-gallery.html');
  await expect(page.locator('#towers .card')).toHaveCount(17 * 5 * 2 - 17 * 2);
  await expect(page.locator('#enemies .card')).toHaveCount(37 * 6);
  await expect(page.locator('canvas')).toHaveCount(17 * 8 + 37 * 6);
});

test('browser unit and headless simulation suite', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone-17-landscape');
  await page.goto('/tests/');
  await expect(page.locator('#summary')).toHaveText(/tests passed$/);
  await expect(page.locator('#results li.fail')).toHaveCount(0);
});

for (const [projectName, safe] of Object.entries(SAFE_AREAS)) {
  test(`${projectName} device smoke`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== projectName);

    const consoleErrors = [];
    const failedRequests = [];
    const externalRequests = [];

    page.on('console', (message) => {
      if (message.type() === 'error'
        && !message.text().includes('network connection was lost')) {
        consoleErrors.push(message.text());
      }
    });
    page.on('requestfailed', (request) => failedRequests.push(request.url()));
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (!['127.0.0.1', 'localhost'].includes(url.hostname)) externalRequests.push(request.url());
    });

    await page.addStyleTag({
      content: `:root { --safe-top:${safe.top}px; --safe-right:${safe.right}px; --safe-bottom:${safe.bottom}px; --safe-left:${safe.left}px; }`,
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate((safeArea) => {
      for (const [key, value] of Object.entries(safeArea)) {
        document.documentElement.style.setProperty(`--safe-${key}`, `${value}px`);
      }
    }, safe);
    await expect(page.locator('#screen-title')).toBeVisible();

    const canvasDprRatios = await page.locator('canvas').evaluateAll((canvases) =>
      canvases.map((canvas) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        return Math.max(canvas.width / rect.width, canvas.height / rect.height);
      }).filter((ratio) => ratio !== null)
    );
    for (const ratio of canvasDprRatios) expect(ratio).toBeLessThanOrEqual(2.01);

    expect(consoleErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
    expect(externalRequests).toEqual([]);

    if (projectName === 'iphone-17-portrait') {
      await page.evaluate(() => document.body.classList.add('in-gameplay'));
      await expect(page.locator('#rotate-overlay')).toBeVisible();
    } else {
      await expect(page.locator('#rotate-overlay')).toBeHidden();
    }

    if (projectName === 'iphone-17-landscape') {
      const hud = page.locator('#hud-topbar');
      await page.locator('#btn-play').click();
      await expect(page.locator('#screen-orbit')).toBeVisible();
      await expect(page.locator('#orbit-selected-canvas')).toBeVisible();
      await expect(page.locator('#orbit-canvas')).toHaveAttribute('tabindex', '0');
      await expect(hud).toBeHidden();

      const clearance = await page.evaluate(() => {
        const style = getComputedStyle(document.documentElement);
        return {
          left: parseFloat(style.getPropertyValue('--safe-left')),
          right: parseFloat(style.getPropertyValue('--safe-right')),
        };
      });
      expect(clearance.left).toBeGreaterThanOrEqual(62);
      expect(clearance.right).toBeGreaterThanOrEqual(62);
    }

    if (projectName === 'iphone-17-landscape') {
      const paletteLayout = await page.evaluate(() => {
        const palette = document.querySelector('#build-palette');
        if (!palette) return null;
        const rect = palette.getBoundingClientRect();
        return {
          width: rect.width,
          clientWidth: palette.clientWidth,
          scrollWidth: palette.scrollWidth,
        };
      });
      expect(paletteLayout?.width).toBeLessThanOrEqual(56);
      expect(paletteLayout?.scrollWidth).toBeLessThanOrEqual(paletteLayout?.clientWidth || 0);
    }

    if (projectName.includes('ipad') && projectName.endsWith('portrait')) {
      await page.locator('#btn-play').click();
      await expect(page.locator('#screen-orbit')).toBeVisible();
    }

    const undersized = await page.locator('button:visible').evaluateAll((buttons) =>
      buttons.map((button) => {
        const rect = button.getBoundingClientRect();
        return { id: button.id || button.textContent?.trim(), width: rect.width, height: rect.height };
      }).filter(({ width, height }) => width < 44 || height < 44)
    );
    expect(undersized).toEqual([]);
  });
}
