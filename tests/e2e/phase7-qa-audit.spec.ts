import { test, expect } from '@playwright/test';

const ALL_8_WIDTHS = [360, 390, 430, 768, 1024, 1280, 1440, 1920];

test.describe('RANGOLI Phase 7 QA, SEO & security verification', () => {
  test('verifies security headers, preview noindex, robots.txt, sitemap.xml, 404 & /api/health', async ({
    page,
    request,
  }) => {
    const homeRes = await page.goto('/');
    expect(homeRes?.status()).toBe(200);
    const headers = homeRes?.headers() ?? {};
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['cross-origin-opener-policy']).toBe('same-origin');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');

    // Preview noindex protection must stay ON before Phase 8 launch
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robotsMeta).toMatch(/noindex/i);

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain('Disallow: /admin');
    expect(robotsText).toContain('Disallow: /checkout');
    expect(robotsText).toContain('Disallow: /api');

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain('/shop');

    const healthRes = await request.get('/api/health');
    expect(healthRes.status()).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.status).toBe('ok');

    // 404 hygiene
    const notFoundRes = await page.goto('/does-not-exist-route');
    expect(notFoundRes?.status()).toBe(404);
  });

  test('regression: /collections/heirloom-edit respects sort=price_asc and passes 8 widths', async ({
    page,
  }) => {
    await page.goto('/collections/heirloom-edit?sort=price_asc', {
      waitUntil: 'networkidle',
    });
    const firstCard = page.locator('[data-slot="storefront-product-card"]').first();
    await expect(firstCard).toContainText(/Ivory Handloom Cotton/i);

    for (const width of ALL_8_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(
        overflow,
        `Horizontal overflow on /collections/heirloom-edit at ${width}px: ${overflow}px`,
      ).toBeLessThanOrEqual(1);
    }

    await page.goto('/wishlist', { waitUntil: 'networkidle' });
    for (const width of ALL_8_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(
        overflow,
        `Horizontal overflow on /wishlist at ${width}px: ${overflow}px`,
      ).toBeLessThanOrEqual(1);
    }
  });
});
