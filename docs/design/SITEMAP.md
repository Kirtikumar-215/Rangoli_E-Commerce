# Sitemap & Page Descriptions — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19

---

## 1. Visual Sitemap

```mermaid
flowchart TD
  Home["/ (Homepage)"]
  Home --> Catalogue["/sarees (All Sarees + Filters)"]
  Home --> Cats["/categories/[slug]"]
  Home --> Colls["/collections/[slug]"]
  Home --> Search["/search?q=..."]
  Home --> Store["/store (Physical Store & Appointment)"]
  Home --> About["/our-craft (Heritage & Brand Story)"]
  Home --> Contact["/contact (Support & Styling Inquiry)"]

  Catalogue --> PDP["/products/[slug] (PDP + Optional 3D Viewer)"]
  Cats --> PDP
  Colls --> PDP
  Search --> PDP

  Home --> Wishlist["/wishlist"]
  Home --> Cart["/cart (Full Cart Page + Global Mini-Cart Drawer)"]
  Cart --> Checkout["/checkout"]
  Checkout --> Confirm["/orders/[orderNumber]/confirmation"]

  Home --> Auth["/login | /signup | /forgot-password"]
  Auth --> Account["/account"]
  Account --> AccOrders["/account/orders & /account/orders/[id]"]
  Account --> AccAddr["/account/addresses"]
  Account --> AccProf["/account/profile & Privacy (DPDP)"]

  Home --> Policies["/policies/* (Privacy, Terms, Shipping, Returns, Payment, Grievance)"]

  Admin["/admin (RBAC + MFA Protected)"]
  Admin --> AdmDash["/admin (Overview KPIs)"]
  Admin --> AdmProd["/admin/products | /categories | /collections | /3d-assets"]
  Admin --> AdmInv["/admin/inventory | /stock-movements | /offline-sale | /import"]
  Admin --> AdmOrd["/admin/orders | /payments | /refunds"]
  Admin --> AdmPromo["/admin/coupons | /reviews | /appointments"]
  Admin --> AdmSys["/admin/locations | /users-roles | /audit-logs | /settings"]
```

---

## 2. Public Storefront Pages

| Route | Rendering Strategy | Primary Purpose & Key Sections |
| :--- | :--- | :--- |
| `/` | ISR / Edge Cached | Editorial luxury hero (2D LCP + optional lazy 3D hero toggle), featured categories, curated collection banners, New Arrivals / Bestsellers strip, heritage craft story (`[PENDING CLIENT INPUT]`), physical store invitation, newsletter signup (DPDP opt-in). |
| `/sarees` | SSR + Dynamic Filters | Complete active saree catalogue, sticky filter sidebar (desktop) / slide-up filter drawer (mobile), URL-synced facets (category, collection, fabric, weave, occasion, color, ₹ price, availability, 3D-available), sort dropdown, pagination. |
| `/categories/[slug]` | ISR + Filter Query | Category editorial header (e.g., Silk, Cotton, Organza — client-confirmed active list), scoped product grid, weave guide blurb, breadcrumbs & JSON-LD. |
| `/collections/[slug]` | ISR + Filter Query | Curated campaign/edit landing page (e.g., Bridal Edit, Festive Edit) with lookbook imagery, narrative intro, and scoped sarees. |
| `/search` | Dynamic SSR | Full-text PostgreSQL search results, typo tolerance, active query chips, category suggestions, zero-results recovery links. |
| `/products/[slug]` | ISR + Live Stock Hydration | Flagship PDP: genuine multi-angle gallery + lazy interactive 3D viewer trigger (`View in 3D`), variant/color swatches, INR price & GST note, saree spec accordion (fabric, weave, origin, zari, length, blouse, care, HSN), PIN-code serviceability check, Online + In-Store availability badges, Add to Cart / Wishlist / Store Viewing inquiry, verified reviews, related sarees. |
| `/store` | Static / ISR | Physical retail store page: verified address, Google Map embed, opening hours, phone/WhatsApp (`[PENDING CLIENT INPUT]`), services (bridal styling, drape assistance), and **Book Store Viewing** form. |
| `/our-craft` | Static / ISR | Brand provenance, weaving traditions, care guide, authenticity assurance (`[PENDING CLIENT INPUT]` — no invented founder story). |
| `/contact` | Static + Server Action | Customer care channels, order/bridal inquiry form (rate-limited, Zod-validated), FAQ accordion, grievance officer link. |

---

## 3. Commerce, Account & Policy Pages

| Route | Auth Required | Primary Purpose |
| :--- | :--- | :--- |
| `/wishlist` | Guest (`localStorage`) or Auth (DB) | Saved sarees with live price/stock status and one-click "Move to Cart". |
| `/cart` | Guest (cookie) or Auth (DB) | Full-page bag review, quantity controls, coupon box, INR GST/shipping summary, stock re-validation alerts. |
| `/checkout` | Auth or Guest (`Q-06`) | Distraction-free checkout: Contact, Indian shipping/billing address + optional GSTIN, delivery vs. store pickup (`Q-11`), coupon/order review, Razorpay payment modal. |
| `/orders/[orderNumber]/confirmation` | Owner session / signed token | Verified post-payment confirmation, itemized summary, invoice download trigger, dispatch estimate. |
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | Public | Supabase Auth flows with redirect-back support and guest cart/wishlist merge. |
| `/account` | Authenticated | Customer dashboard overview (recent orders, default address, quick wishlist link). |
| `/account/orders`, `/account/orders/[id]` | Authenticated (Owner RLS) | Order history, status timeline, tracking link, invoice PDF download, cancel/return request. |
| `/account/addresses` | Authenticated (Owner RLS) | Saved Indian addresses CRUD with PIN validation and default flags. |
| `/account/profile` | Authenticated (Owner RLS) | Name, phone, marketing consent toggles, DPDP data export & account deletion request. |
| `/policies/privacy`, `/terms`, `/shipping`, `/returns`, `/payments-security`, `/cookies`, `/grievance` | Public | Mandatory Indian ecommerce & DPDP Act policy pages with effective dates (`[PENDING CLIENT INPUT]` for legal copy & entity details). |

---

## 4. Admin Portal Pages (`/admin` — RBAC + MFA)

| Route | Allowed Roles | Primary Purpose |
| :--- | :--- | :--- |
| `/admin` | All staff (scoped KPIs) | Revenue (₹), order counts by status, online vs. offline sales today, low-stock alerts, pending reviews/appointments. |
| `/admin/products`, `/new`, `/[id]` | `catalog_manager`, `super_admin` | Full saree & variant CRUD, HSN/GST config, image upload + authentic verification flag, publish guardrails. |
| `/admin/categories`, `/admin/collections` | `catalog_manager`, `super_admin` | Taxonomy, banners, sort orders, featured scheduling. |
| `/admin/3d-assets` | `catalog_manager`, `super_admin` | GLB desktop/mobile upload, budget validation check, poster upload, interactive preview, `has_3d` binding. |
| `/admin/inventory` | `store_manager`, `super_admin` | Multi-location `on_hand`, `reserved`, `available` matrix, low-stock threshold editing. |
| `/admin/stock-movements` | `store_manager`, `super_admin` | Immutable ledger viewer with filter by SKU/location/type/date + CSV export. |
| `/admin/offline-sale` | `store_manager`, `super_admin` | Tablet-friendly fast walk-in sale entry & stock transfer form (`external_bill_ref`, mandatory notes). |
| `/admin/inventory/import` | `store_manager`, `super_admin` | Bulk CSV reconciliation with dry-run diff preview before atomic commit. |
| `/admin/orders`, `/[id]` | `support_agent`, `store_manager`, `super_admin` | Search/filter orders, status progression, courier AWB entry, GST invoice download, internal notes. |
| `/admin/payments` | `super_admin` (finance) | Razorpay payment status, webhook event delivery viewer, settlement reconciliation CSV, refund trigger. |
| `/admin/coupons` | `super_admin` (read: `catalog_manager`) | Promo CRUD, validity windows, usage limits & redemption counts. |
| `/admin/reviews`, `/admin/appointments` | `support_agent`, `store_manager`, `super_admin` | Review moderation queue & physical store appointment workflow. |
| `/admin/locations`, `/users-roles`, `/audit-logs`, `/settings` | `super_admin` | Store locations, staff RBAC management, immutable audit log explorer, feature flags (e.g., COD, store pickup). |

---

## 5. System & Error Routes
- `not-found.tsx` (custom luxury 404 with search & popular categories)
- `error.tsx` / `global-error.tsx` (safe user-facing fallback without stack traces)
- `loading.tsx` skeletons matching layout aspect ratios to preserve CLS
- `/sitemap.xml` & `/robots.txt` (generated dynamically; `/admin`, `/api`, `/account`, `/checkout`, `/cart` disallowed in `robots.txt`)
