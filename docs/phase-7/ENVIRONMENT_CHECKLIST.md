# RANGOLI — Phase 7 Environment Variable Checklist

| Variable | Scope | Required for Staging | Required for Prod | Current Local Status |
| --- | --- | :---: | :---: | :---: |
| `NEXT_PUBLIC_SITE_URL` | Public | Yes | Yes (HTTPS domain) | Default `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes (`ap-south-1`) | Yes (separate ref) | **MISSING** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Yes | **MISSING** |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Yes | Yes | **MISSING** |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | Yes (`rzp_test_*`) | Yes (`rzp_live_*`) | **MISSING** |
| `RAZORPAY_KEY_SECRET` | **Server-Only** | Yes | Yes | **MISSING** |
| `RAZORPAY_WEBHOOK_SECRET` | **Server-Only** | Yes | Yes | **MISSING** |
| `RAZORPAY_MODE` | **Server-Only** | `test` | `live` (approved only) | Default `test` |
| `RAZORPAY_ALLOW_LIVE` | **Server-Only** | `false` | `true` (explicit auth) | Default `false` |
| `CRON_SECRET` | **Server-Only** | Yes (`>= 24 chars`) | Yes (`>= 24 chars`) | **MISSING** |
| `RANGOLI_SELLER_STATE_CODE` | Server-Only | Optional (CA pending) | Yes | Blank (`pending_client_config`) |
| `RANGOLI_SELLER_GSTIN` | Server-Only | Optional (CA pending) | Yes | Blank (`pending_client_config`) |
| `RANGOLI_TAX_ENABLED` | Server-Only | `false` until CA OK | `true` after CA OK | Default `false` |
| `RESEND_API_KEY` | Server-Only | Optional | Yes (email confirm) | Blank |
