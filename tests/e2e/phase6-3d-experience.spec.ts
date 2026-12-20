import { test, expect } from '@playwright/test';

const VIEWPORTS = [360, 390, 768, 1024, 1440, 1920];

test.describe('RANGOLI Phase 6 3D saree experience & asset isolation', () => {
  test('never loads Three.js, R3F, or Drei on unrelated routes or 2D-only PDPs', async ({
    page,
  }) => {
    const threeHits: string[] = [];
    page.on('request', (req) => {
      if (/three|react-three|drei|\.glb/i.test(req.url())) {
        threeHits.push(req.url());
      }
    });

    for (const route of [
      '/',
      '/shop',
      '/cart',
      '/checkout',
      '/product/sample-ivory-gold-raw-silk', // has3D === false
    ]) {
      await page.goto(route, { waitUntil: 'networkidle' });
    }

    expect(threeHits, `Unexpected 3D bundle/model fetch: ${threeHits.join(', ')}`).toEqual(
      [],
    );
  });

  test('3D-enabled PDP remains interactive, passes 6-viewport overflow & zero console errors', async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/product/sample-burgundy-zari-silk', { waitUntil: 'networkidle' });

    const viewer = page.locator('[data-slot="progressive-3d-viewer"]');
    await expect(viewer).toBeVisible();
    await expect(page.getByText(/Awaiting Client GLB/i)).toBeVisible();

    // Activate capability check — passes cleanly on both WebGL 2 and software/headless fallback
    await page.getByRole('button', { name: /Check 3D Capability/i }).click();
    await expect(
      page.getByText(/3D Pipeline Verified on This Device|2D Editorial View Active/i),
    ).toBeVisible();

    // Verify 2D gallery & purchase controls stay completely functional
    await expect(page.getByRole('button', { name: /Add to Shopping Bag/i })).toBeEnabled();

    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(
        overflow,
        `Horizontal overflow on 3D PDP at ${width}px: ${overflow}px`,
      ).toBeLessThanOrEqual(1);
    }

    const isMobile = testInfo.project.name === 'chromium-mobile';
    await page.setViewportSize(
      isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    );
    await viewer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({
      path: `docs/phase-6/audit-screenshots/${isMobile ? 'mobile-390' : 'desktop-1440'}-3d-viewer.png`,
      fullPage: false,
    });

    expect(errors, `Console/page errors on 3D PDP: ${errors.join('; ')}`).toEqual([]);
  });
});
