# RANGOLI — Final Test Report (Phase 8 Handover)

## Exact Final Executed Suite

| Command | Exit | Exact Result |
| --- | :---: | --- |
| `npm run env:check` | `0` | `local`: Mode OK, Supabase not set (preview mode), Razorpay live guard safe |
| `npm run assets:validate` | `0` | `0` `.glb` files found in `public/models/` |
| `npm run lint` (`eslint .`) | `0` | **`0` errors, `0` warnings** |
| `npm run typecheck` (`tsc --noEmit`) | `0` | Clean strict TypeScript pass |
| `npm run test` (`vitest run`) | `0` | **`9/9` test files, `47/47` tests passed** (`8.48s`) |
| `npm run build` (`next build`) | `0` | **`23` routes compiled cleanly** (Turbopack) |
| `npm run test:e2e` (`playwright test`) | `0` | **`43` passed, `1` skipped (desktop-only MegaMenu test on mobile), `0` failed** (`33.6s`) |

*(Previous `npm audit --audit-level=high` in Phase 7 reported **`0` vulnerabilities**; zero dependencies were added or changed in Phase 8.)*

## Staging Tests Not Executed (Blocked on External Credentials)
- Live Supabase staging auth emails, post-login cart/wishlist merge, live catalogue reads, live order insertion
- Live Razorpay Test Mode checkout modal & real webhook delivery
- Real Blender-exported client `.glb` models on physical mobile devices
- Production Lighthouse / RUM Core Web Vitals
