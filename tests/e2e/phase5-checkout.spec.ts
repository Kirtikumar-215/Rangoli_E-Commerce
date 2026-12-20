import { test, expect } from '@playwright/test';

const VIEWPORTS = [360, 390, 768, 1024, 1440, 1920];

test.describe('RANGOLI Phase 5 checkout & order foundation', () => {
  test('checkout validates Indian address, terms & displays explicit pending GST/shipping/Razorpay notices', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    // Seed guest bag via PDP
    await page.goto('/product/sample-burgundy-zari-silk');
    await page.getByRole('button', { name: /Add to Shopping Bag/i }).click();
    await page.locator('[data-slot="cart-drawer"]').waitFor({ state: 'visible' });
    await page.getByRole('link', { name: /Proceed to Checkout/i }).click();

    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.locator('[data-slot="checkout-config-banner"]')).toBeVisible();
    await expect(page.getByText(/Pending client policy/i).first()).toBeVisible();
    await expect(page.getByText(/Pending CA verification/i).first()).toBeVisible();
    await expect(page.getByTestId('checkout-total')).toHaveText('₹24,500');

    // Empty submit triggers validation errors
    await page
      .getByRole('button', { name: /Validate Checkout Details/i })
      .click();
    await expect(page.getByText(/valid email address/i)).toBeVisible();
    await expect(page.getByText(/valid 10-digit Indian mobile/i)).toBeVisible();
    await expect(page.getByText(/valid 6-digit Indian PIN/i)).toBeVisible();

    // Coupon honesty check (requires live Supabase)
    await page.getByPlaceholder(/Coupon code/i).fill('TEST10');
    await page.getByRole('button', { name: /^Apply$/i }).click();
    await expect(
      page.getByText(/requires live Supabase database configuration/i),
    ).toBeVisible();

    // Valid details validate cleanly WITHOUT faking payment/order success
    await page.getByLabel(/Email Address/i).fill('guest@example.com');
    await page.getByLabel(/Mobile Number/i).fill('9876543210');
    await page.getByLabel(/Full Name/i).fill('Priya Sharma');
    await page.getByLabel(/Address Line 1/i).fill('12 Heritage Lane, Colaba');
    await page.getByLabel(/City/i).fill('Mumbai');
    await page.getByLabel(/6-Digit PIN Code/i).fill('400001');
    await page.locator('#terms-accepted').check();

    await page
      .getByRole('button', { name: /Validate Checkout Details/i })
      .click();
    await expect(page.getByTestId('checkout-feedback')).toContainText(
      /Live order creation and payment remain disabled/i,
    );

    expect(errors, `Console/page errors on /checkout: ${errors.join('; ')}`).toEqual([]);
  });

  test('/account/orders renders explicit Supabase unconfigured state without fake orders', async ({
    page,
  }) => {
    const res = await page.goto('/account/orders');
    expect(res?.status()).toBe(200);
    await expect(
      page.getByText(/Supabase Pending Configuration/i),
    ).toBeVisible();
    await expect(
      page.getByText(/No fabricated order records are displayed/i),
    ).toBeVisible();
  });

  test('responsive overflow check across 6 widths & checkout screenshots', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'chromium-mobile';

    await page.goto('/product/sample-burgundy-zari-silk');
    await page.getByRole('button', { name: /Add to Shopping Bag/i }).click();
    await page.locator('[data-slot="cart-drawer"]').waitFor({ state: 'visible' });
    await page.goto('/checkout', { waitUntil: 'networkidle' });

    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(
        overflow,
        `Horizontal overflow on /checkout at ${width}px: ${overflow}px`,
      ).toBeLessThanOrEqual(1);
    }

    const vp = isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const prefix = isMobile ? 'mobile-390' : 'desktop-1440';
    await page.setViewportSize(vp);
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `docs/phase-5/audit-screenshots/${prefix}-checkout.png`,
      fullPage: true,
    });
  });
});
