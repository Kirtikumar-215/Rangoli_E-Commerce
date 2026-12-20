import { test, expect } from '@playwright/test';

const RESPONSIVE_WIDTHS = [360, 390, 430, 768, 1024, 1280, 1440, 1920];

test.describe('RANGOLI Phase 2 storefront verification', () => {
  test('homepage renders core sections with zero critical console errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', { level: 1, name: /Woven in Heritage/i }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: /Featured Categories/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Featured Collections/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /New Arrivals/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Closer to the Sheen/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Experience Drapes/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Notes from the Loom/i })).toBeVisible();

    expect(errors, `Console/page errors found: ${errors.join('; ')}`).toEqual([]);
  });

  test('has no horizontal overflow across all 8 required viewport widths', async ({
    page,
  }) => {
    await page.goto('/');
    for (const width of RESPONSIVE_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Horizontal overflow at ${width}px: ${overflow}px`).toBeLessThanOrEqual(
        1,
      );
    }
  });

  test('mobile navigation drawer opens and closes via Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    const dialog = page.getByRole('dialog', { name: /Mobile navigation/i });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('all primary internal routes respond with 200', async ({ page }) => {
    const routes = [
      '/',
      '/shop',
      '/collections',
      '/about',
      '/contact',
      '/visit-store',
      '/cart',
      '/checkout',
      '/account',
      '/admin',
      '/product/sample-burgundy-zari-silk',
    ];
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), `Unexpected status for ${route}`).toBe(200);
    }
  });

  test('3D teaser falls back gracefully to 2D view without crashing', async ({ page }) => {
    await page.goto('/');
    const btn = page.getByRole('button', { name: /Check 3D Capability/i });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    // Either WebGL 2 ready notice (desktop GPU) OR 2D editorial fallback (headless/no WebGL2)
    await expect(
      page.getByText(/3D Pipeline Verified on This Device|2D Editorial View Active/i),
    ).toBeVisible();
  });

  test('all rendered images on homepage load successfully', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      const step = Math.max(window.innerHeight * 0.75, 400);
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 150));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, 10000);
            img.addEventListener(
              'load',
              () => {
                clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
            img.addEventListener(
              'error',
              () => {
                clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
          });
        }),
      );
    });
    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img'))
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src')),
    );
    expect(brokenImages, `Broken images: ${brokenImages.join(', ')}`).toEqual([]);
  });

  test('desktop Shop mega-menu stays open on hover+click and closes via Escape', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'chromium-mobile', 'Desktop only');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /^Shop$/i }).click();
    const megaMenu = page.locator('[data-slot="mega-menu"]');
    await expect(megaMenu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(megaMenu).toBeHidden();
  });

  test('capture visual verification screenshots', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'chromium-mobile';
    await page.setViewportSize(
      isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    );
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      const step = Math.max(window.innerHeight * 0.8, 500);
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 250));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 400));
    });
    await page.screenshot({
      path: `test-results/${isMobile ? 'mobile-390' : 'desktop-1440'}-full.png`,
      fullPage: true,
    });
    await page.screenshot({
      path: `test-results/${isMobile ? 'mobile-390' : 'desktop-1440'}-hero.png`,
      fullPage: false,
    });
  });
});
