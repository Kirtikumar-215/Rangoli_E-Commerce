import { test, expect } from '@playwright/test';

const PHASE4_WIDTHS = [360, 390, 768, 1024, 1440, 1920];

test.describe('RANGOLI Phase 4 storefront & shopping experience', () => {
  test('catalogue loads with preview banner, search, filters, sorting & pagination', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/shop');
    await expect(page.getByText(/Preview Mode Active|Sample Preview/i).first()).toBeVisible();
    await expect(page.getByText(/8 pieces/i)).toBeVisible();
    await expect(page.getByText(/Page 1 of 2/i)).toBeVisible();

    // Sort price low-to-high
    await page.getByLabel(/Sort sarees/i).selectOption('price_asc');
    await expect(page).toHaveURL(/sort=price_asc/);
    const firstCard = page.locator('[data-slot="storefront-product-card"]').first();
    await expect(firstCard).toContainText(/Ivory Handloom Cotton/i);

    // Navigate to pagination page 2
    await page.getByRole('button', { name: /^Next$/i }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/Page 2 of 2/i)).toBeVisible();
    await expect(page.locator('[data-slot="storefront-product-card"]')).toHaveCount(2);

    // Search by SKU
    await page
      .getByPlaceholder(/Search name, SKU, fabric, colour/i)
      .fill('SAMPLE-BRD-003-TEL-1OF1');
    await page.getByRole('button', { name: /^Search$/i }).click();
    await expect(page).toHaveURL(/q=SAMPLE-BRD-003-TEL-1OF1/);
    await expect(page.getByText(/1 piece/i)).toBeVisible();
    await expect(page.locator('[data-slot="storefront-product-card"]')).toHaveCount(1);

    // Clear all filters
    await page.getByRole('button', { name: /^Clear All$/i }).first().click();
    await expect(page.getByText(/8 pieces/i)).toBeVisible();

    expect(errors, `Console/page errors on /shop: ${errors.join('; ')}`).toEqual([]);
  });

  test('curated collection route /collections/heirloom-edit renders filtered edits', async ({
    page,
  }) => {
    const res = await page.goto('/collections/heirloom-edit');
    expect(res?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { level: 1, name: /The Heirloom Silk Archive/i }),
    ).toBeVisible();
    expect(
      await page.locator('[data-slot="storefront-product-card"]').count(),
    ).toBeGreaterThanOrEqual(4);
  });

  test('PDP supports gallery zoom, variant switching, 1-of-1 cap & out-of-stock blocking', async ({
    page,
  }) => {
    // Multi-variant PDP + Gallery Zoom Lightbox
    await page.goto('/product/sample-burgundy-zari-silk');
    await expect(page.getByText('SAMPLE-SLK-001-BRG').first()).toBeVisible();

    await page.getByRole('button', { name: /Royal Maroon/i }).click();
    await expect(page.getByText('SAMPLE-SLK-001-MRN').first()).toBeVisible();
    await expect(page.getByText(/One-of-a-Kind · Max Qty 1/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Increase quantity/i })).toBeDisabled();

    // Open & close lightbox via Escape
    await page.getByRole('button', { name: /Enlarge/i }).click();
    const lightbox = page.locator('[data-slot="product-lightbox"]');
    await expect(lightbox).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();

    // Pure one-of-one saree enforces max qty 1
    await page.goto('/product/sample-peacock-teal-silk');
    await expect(page.getByTestId('pdp-quantity')).toHaveText('1');
    await expect(page.getByRole('button', { name: /Increase quantity/i })).toBeDisabled();

    // Out-of-stock saree blocks purchase
    await page.goto('/product/sample-crimson-bridal-archive');
    await expect(
      page.getByRole('button', { name: /Out of Stock/i }).first(),
    ).toBeDisabled();
    await expect(page.getByText(/currently unavailable/i)).toBeVisible();
  });

  test('cart drawer, server revalidation, reload persistence & /cart work end-to-end', async ({
    page,
  }) => {
    await page.goto('/product/sample-burgundy-zari-silk');
    await page.getByRole('button', { name: /Add to Shopping Bag/i }).click();

    const drawer = page.locator('[data-slot="cart-drawer"]');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText(/₹24,500/).first()).toBeVisible();

    // Increment quantity inside Cart Drawer
    await drawer.getByRole('button', { name: /Increase quantity/i }).click();
    await expect(drawer.getByText(/₹49,000/).first()).toBeVisible();

    // Navigate to /cart and verify guest persistence across full page reload
    await drawer.getByRole('link', { name: /View Full Shopping Bag/i }).click();
    await expect(page).toHaveURL(/\/cart/);
    await expect(page.getByTestId('cart-subtotal')).toHaveText('₹49,000');

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByTestId('cart-subtotal')).toHaveText('₹49,000');

    // Remove item & verify empty state
    await page.getByRole('button', { name: /^Remove$/i }).click();
    await expect(page.getByText(/Your shopping bag is empty/i)).toBeVisible();
  });

  test('wishlist page and header SearchOverlay work cleanly', async ({ page }, testInfo) => {
    await page.goto('/product/sample-ivory-gold-raw-silk');
    await page.getByRole('button', { name: /Save to wishlist/i }).click();

    await page.goto('/wishlist');
    await expect(page.getByText(/Ivory Gold Raw Silk/i)).toBeVisible();

    // Move to bag opens Cart Drawer
    await page.getByRole('button', { name: /Move to Bag/i }).click();
    await expect(page.locator('[data-slot="cart-drawer"]')).toBeVisible();
    await page.keyboard.press('Escape');

    // Remove from wishlist
    await page.getByRole('button', { name: /Remove .* from wishlist/i }).click();
    await expect(page.getByText(/No saved sarees yet/i)).toBeVisible();

    if (testInfo.project.name !== 'chromium-mobile') {
      await page.getByRole('button', { name: /Search saree catalogue/i }).click();
      const searchDialog = page.getByRole('dialog', {
        name: /Search RANGOLI catalogue/i,
      });
      await expect(searchDialog).toBeVisible();
      await searchDialog
        .getByPlaceholder(/Search sarees by name, SKU/i)
        .fill('Silk');
      await searchDialog.getByRole('button', { name: /^Search$/i }).click();
      await expect(page).toHaveURL(/\/shop\?q=Silk/);
    }
  });

  test('responsive overflow check across 6 viewports & visual screenshots', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'chromium-mobile';
    const routes = [
      '/shop',
      '/product/sample-burgundy-zari-silk',
      '/cart',
      '/wishlist',
    ];

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'networkidle' });
      for (const width of PHASE4_WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(
          overflow,
          `Horizontal overflow on ${route} at ${width}px: ${overflow}px`,
        ).toBeLessThanOrEqual(1);
      }
    }

    // Save desktop/mobile verification screenshots
    const vp = isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const prefix = isMobile ? 'mobile-390' : 'desktop-1440';
    await page.setViewportSize(vp);

    await page.goto('/shop', { waitUntil: 'networkidle' });
    await page.screenshot({
      path: `docs/phase-4/audit-screenshots/${prefix}-shop.png`,
      fullPage: true,
    });

    await page.goto('/product/sample-burgundy-zari-silk', { waitUntil: 'networkidle' });
    await page.screenshot({
      path: `docs/phase-4/audit-screenshots/${prefix}-pdp.png`,
      fullPage: true,
    });

    await page.getByRole('button', { name: /Add to Shopping Bag/i }).click();
    await page.locator('[data-slot="cart-drawer"]').waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `docs/phase-4/audit-screenshots/${prefix}-cart-drawer.png`,
      fullPage: false,
    });

    await page.goto('/cart', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `docs/phase-4/audit-screenshots/${prefix}-cart.png`,
      fullPage: true,
    });
  });

  test('Three.js is not loaded on /shop initial render', async ({ page }) => {
    const threeRequests: string[] = [];
    page.on('request', (req) => {
      if (/three|react-three|drei/i.test(req.url())) {
        threeRequests.push(req.url());
      }
    });
    await page.goto('/shop', { waitUntil: 'networkidle' });
    expect(threeRequests).toEqual([]);
  });
});
