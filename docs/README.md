# RANGOLI — Documentation Index

**Project:** RANGOLI — Premium 3D Saree Ecommerce Platform  
**Phase:** 1 of 8 — Project Foundation & Requirements  
**Mode:** Planning, Research & Documentation (No application code implemented in Phase 1)  
**Document Status:** Draft for Client & Stakeholder Approval  
**Last Updated:** 2026-12-19

> **Epistemic Convention:** Every document in this repository distinguishes facts and decisions using four explicit markers:
> - **`[CONFIRMED]`** — Directly specified in the Phase 1 master brief or verified from live tooling/official documentation.
> - **`[ASSUMPTION]`** — Reasonable planning assumption used to progress architecture; must be validated with the client before Phase 2/3 lock-in.
> - **`[RECOMMENDATION]`** — Technical or product recommendation proposed for client approval.
> - **`[PENDING CLIENT INPUT]`** — Missing business, legal, brand, or operational information; **never fabricated**.

---

## Navigation

### 1. Project & Requirements (`docs/project/`)
| Document | Purpose |
| :--- | :--- |
| [PROJECT_OVERVIEW.md](project/PROJECT_OVERVIEW.md) | Executive summary, vision, objectives, omnichannel context, and key principles |
| [BUSINESS_REQUIREMENTS.md](project/BUSINESS_REQUIREMENTS.md) | Objectives, personas, sales channels, saree catalogue model, journeys, workflows |
| [FUNCTIONAL_REQUIREMENTS.md](project/FUNCTIONAL_REQUIREMENTS.md) | Traceable FR catalogue covering all 17 platform functional areas |
| [NON_FUNCTIONAL_REQUIREMENTS.md](project/NON_FUNCTIONAL_REQUIREMENTS.md) | Performance, WebGL budget, reliability, security, accessibility, SEO, compliance |
| [SCOPE_AND_ASSUMPTIONS.md](project/SCOPE_AND_ASSUMPTIONS.md) | In-scope / out-of-scope boundaries, assumptions, confirmed facts, open client questions |

### 2. Architecture & Security (`docs/architecture/`)
| Document | Purpose |
| :--- | :--- |
| [SYSTEM_ARCHITECTURE.md](architecture/SYSTEM_ARCHITECTURE.md) | Verified stack matrix, ADRs, trade-offs, system boundaries, and topology |
| [DATABASE_DESIGN.md](architecture/DATABASE_DESIGN.md) | ER diagram, PostgreSQL relational schema, constraints, indexes, business invariants |
| [SECURITY_ARCHITECTURE.md](architecture/SECURITY_ARCHITECTURE.md) | Auth, RBAC, Supabase RLS, validation, Razorpay HMAC/webhook security, DPDP Act |
| [INTEGRATION_ARCHITECTURE.md](architecture/INTEGRATION_ARCHITECTURE.md) | Razorpay, Supabase, shipping, notifications, physical-store inventory bridge |
| [`diagrams/`](architecture/diagrams/) | Standalone Mermaid (`.mmd`) diagram sources for validation and export |

### 3. Design & UX (`docs/design/`)
| Document | Purpose |
| :--- | :--- |
| [SITEMAP.md](design/SITEMAP.md) | Full storefront, account, store, policy, and admin sitemap with page briefs |
| [DESIGN_DIRECTION.md](design/DESIGN_DIRECTION.md) | Premium Indian heritage editorial visual direction, typography, palette, motion |
| [RESPONSIVE_REQUIREMENTS.md](design/RESPONSIVE_REQUIREMENTS.md) | Breakpoints, mobile-first commerce, touch targets, WebGL viewport adaptation |

### 4. 3D Experience (`docs/3d/`)
| Document | Purpose |
| :--- | :--- |
| [THREE_D_ARCHITECTURE.md](3d/THREE_D_ARCHITECTURE.md) | R3F/Drei scene architecture, shader strategy, lazy loading, mobile/no-WebGL fallbacks |
| [ASSET_PIPELINE.md](3d/ASSET_PIPELINE.md) | Blender LTS → Draco + KTX2/Basis GLB pipeline, QA checklist, asset budgets |

### 5. Testing (`docs/testing/`)
| Document | Purpose |
| :--- | :--- |
| [TEST_STRATEGY.md](testing/TEST_STRATEGY.md) | Unit, integration, E2E, security/RLS, accessibility, performance, payment testing |

### 6. Planning & Governance (`docs/planning/`)
| Document | Purpose |
| :--- | :--- |
| [ROADMAP.md](planning/ROADMAP.md) | Full 8-phase execution plan with dependencies, milestones, risks, acceptance criteria |
| [PHASE_1_ACCEPTANCE.md](planning/PHASE_1_ACCEPTANCE.md) | Phase 1 acceptance checklist and gate status |
| [RISK_REGISTER.md](planning/RISK_REGISTER.md) | Technical, business, inventory, 3D, compliance, and delivery risk register |

### 7. Reports (`docs/reports/`)
| Document | Purpose |
| :--- | :--- |
| [PHASE_1_COMPLETION_REPORT.md](reports/PHASE_1_COMPLETION_REPORT.md) | Executive summary of Phase 1 deliverables, blockers, and Phase 2 recommendation |
| [PHASE_1_1_TECHNICAL_VERIFICATION.md](reports/PHASE_1_1_TECHNICAL_VERIFICATION.md) | Final Phase 1.1 audit: failed command, Node 24 LTS, dist-tags, TS 6/ESLint 10, doc fixes |

### 8. Phase 2 Reports (`docs/phase-2/`)
| Document | Purpose |
| :--- | :--- |
| [IMPLEMENTATION_REPORT.md](phase-2/IMPLEMENTATION_REPORT.md) | Phase 2 summary, structure, dependencies, homepage sections & readiness |
| [DESIGN_SYSTEM.md](phase-2/DESIGN_SYSTEM.md) | Verified Phase 2 tokens, burgundy/gold/ivory palette, typography & motion rules |
| [COMPONENT_ARCHITECTURE.md](phase-2/COMPONENT_ARCHITECTURE.md) | Complete component inventory, Server/Client boundaries & `proxy.ts` |
| [RESPONSIVE_TEST_REPORT.md](phase-2/RESPONSIVE_TEST_REPORT.md) | 8-viewport responsive matrix & screenshot review |
| [PERFORMANCE_REPORT.md](phase-2/PERFORMANCE_REPORT.md) | Measured bundle sizes, lazy 3D code-split & image/font optimizations |
| [TEST_REPORT.md](phase-2/TEST_REPORT.md) | ESLint, TypeScript, Vitest, build & Playwright results |
| [KNOWN_LIMITATIONS.md](phase-2/KNOWN_LIMITATIONS.md) | Temporary AI-generated asset replacement tracker & Phase 2 boundaries |
| [PHASE_2_1_AUDIT_REPORT.md](phase-2/PHASE_2_1_AUDIT_REPORT.md) | Live Chromium visual, functional, 3D, image, contrast & bundle audit |

### 9. Phase 3 Reports (`docs/phase-3/`)
| Document | Purpose |
| :--- | :--- |
| [IMPLEMENTATION_REPORT.md](phase-3/IMPLEMENTATION_REPORT.md) | Phase 3 summary, local vs. cloud completion & readiness |
| [DATABASE_MIGRATION_REPORT.md](phase-3/DATABASE_MIGRATION_REPORT.md) | 7 ordered SQL migrations & documented deviations (`DEV-001`–`DEV-005`) |
| [AUTHENTICATION_REPORT.md](phase-3/AUTHENTICATION_REPORT.md) | Supabase SSR auth, `proxy.ts`, callback & Server Actions |
| [RLS_POLICY_REPORT.md](phase-3/RLS_POLICY_REPORT.md) | 32-table RLS coverage, RBAC matrix & `SECURITY DEFINER` hardening |
| [INVENTORY_FOUNDATION_REPORT.md](phase-3/INVENTORY_FOUNDATION_REPORT.md) | Atomic RPCs, 1-of-1 saree safety, QC returns & ledger reconciliation |
| [STORAGE_REPORT.md](phase-3/STORAGE_REPORT.md) | 4 Storage buckets, MIME/size caps & naming conventions |
| [SECURITY_AUDIT.md](phase-3/SECURITY_AUDIT.md) | Security controls verified & transitive peer notes |
| [TEST_REPORT.md](phase-3/TEST_REPORT.md) | Real PostgreSQL (PGlite) + unit test results & cloud test gaps |
| [KNOWN_LIMITATIONS.md](phase-3/KNOWN_LIMITATIONS.md) | Local vs. cloud status, missing Supabase creds & Phase 4+ handoff |

### 10. Phase 4 Reports (`docs/phase-4/`)
| Document | Purpose |
| :--- | :--- |
| [IMPLEMENTATION_REPORT.md](phase-4/IMPLEMENTATION_REPORT.md) | Phase 4 summary, routes, files, verification results & visual polish |
| [CATALOGUE_REPORT.md](phase-4/CATALOGUE_REPORT.md) | `/shop`, `/collections/[slug]`, search, filters, sorting, pagination & SearchOverlay |
| [PRODUCT_DETAIL_REPORT.md](phase-4/PRODUCT_DETAIL_REPORT.md) | `/product/[slug]`, gallery lightbox, variants, 1-of-1/OOS enforcement & sticky mobile bar |
| [CART_REPORT.md](phase-4/CART_REPORT.md) | `CartDrawer`, `/cart`, `/api/cart/revalidate`, guest persistence & merge actions |
| [WISHLIST_REPORT.md](phase-4/WISHLIST_REPORT.md) | `/wishlist`, guest persistence, Move to Bag & authenticated sync actions |
| [SUPABASE_INTEGRATION_REPORT.md](phase-4/SUPABASE_INTEGRATION_REPORT.md) | Dual-mode adapter, RLS security checks & deferred cloud tests |
| [3D_INTEGRATION_REPORT.md](phase-4/3D_INTEGRATION_REPORT.md) | Lazy `Progressive3DViewer` PDP integration, mobile fix & zero-Three.js check |
| [RESPONSIVE_AUDIT.md](phase-4/RESPONSIVE_AUDIT.md) | 6-viewport overflow results & inspected desktop/mobile screenshots |
| [TEST_REPORT.md](phase-4/TEST_REPORT.md) | Exact lint, typecheck, Vitest (`25/25`), build & Playwright (`29 passed`) results |
| [KNOWN_LIMITATIONS.md](phase-4/KNOWN_LIMITATIONS.md) | Preview mode limits, Phase 5/6 boundaries & bug fixes |

### 11. Phase 5 Reports (`docs/phase-5/`)
| Document | Purpose |
| :--- | :--- |
| [IMPLEMENTATION_REPORT.md](phase-5/IMPLEMENTATION_REPORT.md) | Phase 5 summary, routes, files, verification & screenshots |
| [CHECKOUT_REPORT.md](phase-5/CHECKOUT_REPORT.md) | Guest/auth checkout, Indian addresses, coupons & pending-policy honesty |
| [PAYMENT_INTEGRATION_REPORT.md](phase-5/PAYMENT_INTEGRATION_REPORT.md) | Razorpay Test Mode REST adapter, HMAC-SHA256 & raw-body webhooks |
| [ORDER_MANAGEMENT_REPORT.md](phase-5/ORDER_MANAGEMENT_REPORT.md) | Lifecycle state machines, snapshots, cancellation, refunds & invoices |
| [INVENTORY_LIFECYCLE_REPORT.md](phase-5/INVENTORY_LIFECYCLE_REPORT.md) | Atomic reserve/consume/release RPCs & pre-expiry Razorpay check |
| [SECURITY_AUDIT.md](phase-5/SECURITY_AUDIT.md) | Tamper protection, timing-safe HMAC, live-key guard, IDOR & RLS checks |
| [TEST_REPORT.md](phase-5/TEST_REPORT.md) | Exact lint, typecheck, Vitest (`36/36`), build & Playwright (`35 passed`) results |
| [CONFIGURATION_GUIDE.md](phase-5/CONFIGURATION_GUIDE.md) | Staging Supabase, Razorpay Test Mode & `CRON_SECRET` setup |
| [KNOWN_LIMITATIONS.md](phase-5/KNOWN_LIMITATIONS.md) | Credential blockers, pending client policies & fixes logged |

### 12. Phase 6 Reports (`docs/phase-6/`)
| Document | Purpose |
| :--- | :--- |
| [IMPLEMENTATION_REPORT.md](phase-6/IMPLEMENTATION_REPORT.md) | Phase 6 summary, viewer, pipeline, env check & verification |
| [VIEWER_ARCHITECTURE.md](phase-6/VIEWER_ARCHITECTURE.md) | Lazy R3F v9 stage, presets, lighting, disposal & fallback |
| [ASSET_PIPELINE.md](phase-6/ASSET_PIPELINE.md) | Repeatable Blender LTS → Draco/KTX2 → validation CLI workflow |
| [MODEL_OPTIMIZATION_REPORT.md](phase-6/MODEL_OPTIMIZATION_REPORT.md) | Budgets (`8 MB` desktop / `3.5 MB` mobile) & validator rules |
| [PRODUCT_INTEGRATION_REPORT.md](phase-6/PRODUCT_INTEGRATION_REPORT.md) | Optional `resolveProduct3DAsset` mapping & URL safety |
| [PERFORMANCE_REPORT.md](phase-6/PERFORMANCE_REPORT.md) | Measured bundle chunks & zero-Three.js route isolation |
| [ACCESSIBILITY_REPORT.md](phase-6/ACCESSIBILITY_REPORT.md) | Keyboard controls, ARIA, reduced motion & 2D parity |
| [TEST_REPORT.md](phase-6/TEST_REPORT.md) | Exact `assets:validate`, lint, typecheck, Vitest (`43/43`), build & Playwright (`39 passed`) |
| [KNOWN_LIMITATIONS.md](phase-6/KNOWN_LIMITATIONS.md) | Missing Blender/GLBs, decoders & deferred hardware QA |

### 13. Phase 7 Reports (`docs/phase-7/`)
| Document | Purpose |
| :--- | :--- |
| [IMPLEMENTATION_REPORT.md](phase-7/IMPLEMENTATION_REPORT.md) | Phase 7 summary, fixes applied, verification & readiness verdict |
| [FULL_SYSTEM_AUDIT.md](phase-7/FULL_SYSTEM_AUDIT.md) | Prioritized findings register (`F-01`–`F-12`) |
| [SECURITY_AUDIT.md](phase-7/SECURITY_AUDIT.md) | `npm audit`, headers, rate limits, RLS, HMAC & secret checks |
| [CUSTOMER_JOURNEY_REPORT.md](phase-7/CUSTOMER_JOURNEY_REPORT.md) | End-to-end matrix across 18 customer journeys |
| [PAYMENT_RELIABILITY_REPORT.md](phase-7/PAYMENT_RELIABILITY_REPORT.md) | Server totals, idempotency, webhooks, cron & refunds |
| [PERFORMANCE_REPORT.md](phase-7/PERFORMANCE_REPORT.md) | Measured Turbopack chunks & lazy 3D isolation |
| [ACCESSIBILITY_REPORT.md](phase-7/ACCESSIBILITY_REPORT.md) | 8-viewport responsive matrix & ARIA/reduced-motion QA |
| [SEO_AUDIT.md](phase-7/SEO_AUDIT.md) | Canonicals, `noindex`, `robots.txt`, `sitemap.xml` & `404` checks |
| [DEPLOYMENT_READINESS.md](phase-7/DEPLOYMENT_READINESS.md) | Staging provisioning, migrations, cron, backups & rollback |
| [ENVIRONMENT_CHECKLIST.md](phase-7/ENVIRONMENT_CHECKLIST.md) | Exact staging/prod env matrix |
| [TEST_REPORT.md](phase-7/TEST_REPORT.md) | Exact QA run (`47/47` unit, `43 passed` E2E, `0` audit vulns) |
| [KNOWN_LIMITATIONS.md](phase-7/KNOWN_LIMITATIONS.md) | Remaining launch blockers & operational notes |

### 14. Phase 8 Client Handover Package (`docs/phase-8/`)
| Document | Purpose |
| :--- | :--- |
| [FINAL_PROJECT_REPORT.md](phase-8/FINAL_PROJECT_REPORT.md) | Executive handover summary & Final Acceptance Matrix |
| [DEPLOYMENT_REPORT.md](phase-8/DEPLOYMENT_REPORT.md) | `vercel.json`, cron `GET` fix, `.gitignore` & deployment status |
| [STAGING_VERIFICATION_REPORT.md](phase-8/STAGING_VERIFICATION_REPORT.md) | Exact blockers & step-by-step staging unblock runbook |
| [PRODUCTION_LAUNCH_CHECKLIST.md](phase-8/PRODUCTION_LAUNCH_CHECKLIST.md) | Mandatory pre-launch gate checklist |
| [CLIENT_INPUT_CHECKLIST.md](phase-8/CLIENT_INPUT_CHECKLIST.md) | Complete client info, legal, tax, SKU & media request list |
| [ENVIRONMENT_SETUP_GUIDE.md](phase-8/ENVIRONMENT_SETUP_GUIDE.md) | Local / Staging / Production environment setup |
| [DATABASE_OPERATIONS_GUIDE.md](phase-8/DATABASE_OPERATIONS_GUIDE.md) | 7 migrations, immutable ledger & safe RPC rules |
| [ADMIN_AND_STORE_OPERATIONS_GUIDE.md](phase-8/ADMIN_AND_STORE_OPERATIONS_GUIDE.md) | Adding sarees, walk-in sales, returns & 3D asset handoff |
| [PAYMENT_OPERATIONS_GUIDE.md](phase-8/PAYMENT_OPERATIONS_GUIDE.md) | Razorpay verification, reconciliation, refunds & kill switch |
| [BACKUP_AND_RECOVERY_GUIDE.md](phase-8/BACKUP_AND_RECOVERY_GUIDE.md) | PITR backups, compensating entries & rollback |
| [MAINTENANCE_GUIDE.md](phase-8/MAINTENANCE_GUIDE.md) | Routine checks, Node 24 pin, rotation & monitoring |
| [KNOWN_LIMITATIONS.md](phase-8/KNOWN_LIMITATIONS.md) | Open external blockers & scope notes |
| [FINAL_TEST_REPORT.md](phase-8/FINAL_TEST_REPORT.md) | Exact final Phase 8 verification results |

---

## Standalone Diagrams (`docs/architecture/diagrams/`)
1. [system-architecture.mmd](architecture/diagrams/system-architecture.mmd)
2. [er-diagram.mmd](architecture/diagrams/er-diagram.mmd)
3. [checkout-payment-flow.mmd](architecture/diagrams/checkout-payment-flow.mmd)
4. [inventory-sync-flow.mmd](architecture/diagrams/inventory-sync-flow.mmd)
5. [three-d-pipeline.mmd](architecture/diagrams/three-d-pipeline.mmd)
6. [auth-rls-flow.mmd](architecture/diagrams/auth-rls-flow.mmd)
