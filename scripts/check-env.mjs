#!/usr/bin/env node
/**
 * RANGOLI Environment Readiness Checker (Never prints secret values!)
 * Usage:
 *   npm run env:check           (checks 'local' preview/dev baseline)
 *   node scripts/check-env.mjs staging
 *   node scripts/check-env.mjs production
 */

const mode = (process.argv[2] ?? 'local').toLowerCase();
if (!['local', 'staging', 'production'].includes(mode)) {
  console.error(`[env-check] Unknown target "${mode}". Use local | staging | production.`);
  process.exit(1);
}

const get = (k) => (process.env[k] ?? '').trim();

const checks = [];
const add = (name, ok, detail) => checks.push({ name, ok, detail });

const siteUrl = get('NEXT_PUBLIC_SITE_URL');
const supaUrl = get('NEXT_PUBLIC_SUPABASE_URL');
const supaAnon = get('NEXT_PUBLIC_SUPABASE_ANON_KEY');
const supaService = get('SUPABASE_SERVICE_ROLE_KEY');
const rzpKey = get('NEXT_PUBLIC_RAZORPAY_KEY_ID');
const rzpSecret = get('RAZORPAY_KEY_SECRET');
const rzpWh = get('RAZORPAY_WEBHOOK_SECRET');
const rzpMode = (get('RAZORPAY_MODE') || 'test').toLowerCase();
const rzpAllowLive = get('RAZORPAY_ALLOW_LIVE') === 'true';
const cronSecret = get('CRON_SECRET');
const taxEnabled = get('RANGOLI_TAX_ENABLED') === 'true';
const sellerState = get('RANGOLI_SELLER_STATE_CODE');
const sellerGstin = get('RANGOLI_SELLER_GSTIN');

if (mode === 'local') {
  add('Mode', true, 'Local dev (missing cloud keys cleanly stay in Preview Mode)');
  add('Supabase URL/Anon', Boolean(supaUrl && supaAnon), supaUrl && supaAnon ? 'set' : 'not set (preview mode)');
  add('Razorpay Live Guard', !rzpKey.startsWith('rzp_live_'), rzpKey.startsWith('rzp_live_') ? 'ERROR: rzp_live_ forbidden locally' : 'safe');
} else {
  add('NEXT_PUBLIC_SITE_URL', siteUrl.startsWith('https://'), siteUrl.startsWith('https://') ? 'HTTPS configured' : 'MISSING or not HTTPS');
  add('Supabase Public Env', Boolean(supaUrl.startsWith('https://') && supaAnon.length >= 20), supaUrl && supaAnon ? 'set' : 'MISSING');
  add('SUPABASE_SERVICE_ROLE_KEY', supaService.length >= 20, supaService ? 'set (length ok)' : 'MISSING');
  add('CRON_SECRET', cronSecret.length >= 24, cronSecret.length >= 24 ? 'set (>=24 chars)' : 'MISSING or <24 chars');

  if (mode === 'staging') {
    add('Razorpay Test Key', rzpKey.startsWith('rzp_test_'), rzpKey.startsWith('rzp_test_') ? 'rzp_test_ verified' : 'MISSING or not rzp_test_');
    add('Razorpay Secrets', Boolean(rzpSecret && rzpWh), rzpSecret && rzpWh ? 'set' : 'MISSING');
    add('Live Mode Disabled', rzpMode === 'test' && !rzpAllowLive, 'RAZORPAY_MODE=test, ALLOW_LIVE=false required');
  }

  if (mode === 'production') {
    add('Razorpay Key (Live Auth Required)', rzpKey.startsWith('rzp_live_') && rzpMode === 'live' && rzpAllowLive, 'requires explicit client live authorization');
    add('Razorpay Secrets', Boolean(rzpSecret && rzpWh), rzpSecret && rzpWh ? 'set' : 'MISSING');
    add('CA-Verified GST Config', Boolean(taxEnabled && sellerState && sellerGstin), taxEnabled && sellerState && sellerGstin ? 'configured' : 'PENDING CA/CLIENT INPUT');
    add('RESEND_API_KEY', Boolean(get('RESEND_API_KEY')), get('RESEND_API_KEY') ? 'set' : 'MISSING (transactional emails)');
  }
}

let failed = 0;
console.log(`[env-check] Target: ${mode}`);
for (const c of checks) {
  console.log(`  [${c.ok ? 'OK' : 'MISSING'}] ${c.name} — ${c.detail}`);
  if (!c.ok) failed += 1;
}

if (mode === 'local') {
  process.exit(checks.some((c) => c.name === 'Razorpay Live Guard' && !c.ok) ? 1 : 0);
}
process.exit(failed > 0 ? 1 : 0);
