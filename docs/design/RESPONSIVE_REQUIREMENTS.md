# Responsive Design Requirements — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19

---

## 1. Mobile-First Context

In Indian premium saree ecommerce, a large share of discovery and UPI checkout happens on **smartphones (360–430 px wide)** over variable **4G/5G networks**, while high-intent bridal browsing, 3D inspection, and Admin operations happen heavily on **tablets & desktops**. Design is strictly **mobile-first**.

---

## 2. Breakpoint Matrix (Tailwind CSS v4 Defaults)

| Breakpoint | Width | Target Devices | Layout Adaptations |
| :--- | :--- | :--- | :--- |
| **Base (`xs`)** | `360–639 px` | Android budget/flagship phones, iPhones | 2-column compact product grid (or 1-col editorial toggle), bottom-sheet filter drawer, sticky mobile PDP Add-to-Cart bar, stacked checkout |
| **`sm`** | `640–767 px` | Large phones / mini landscape | 2-column airy grid, wider thumbnails |
| **`md`** | `768–1023 px` | iPad / Android tablets (portrait) | 3-column grid, split PDP (gallery + info), tablet-friendly Admin offline-sale console |
| **`lg`** | `1024–1279 px` | Laptops / tablets (landscape) | 3–4 column grid, persistent left filter sidebar, horizontal mega-menu |
| **`xl`** | `1280–1535 px` | Standard desktop | 4-column grid, generous editorial max-width container (`1440px`), full 3D camera dock |
| **`2xl`** | `1536 px+` | Wide monitors | Centered max-width content rail (`max-w-[1440px]`–`1600px`); full-bleed hero banners only |

---

## 3. Touch, Ergonomics & Navigation Rules

- **Minimum Touch Target:** `44 × 44 px` for all interactive elements (buttons, color swatches, quantity steppers, wishlist icons, filter chips, pagination).
- **Sticky Mobile PDP Action Bar:** Fixed bottom bar (respecting iOS `env(safe-area-inset-bottom)`) showing price (₹) and primary `Add to Cart` button once the main button scrolls out of view.
- **No Horizontal Overflow:** Strictly zero unintended horizontal scrolling at `360 px` viewport width.
- **Mobile Header:** Compact single row (`56–64 px`) with Menu drawer, centered/left Brand mark, Search trigger, Wishlist/Cart icon with count.
- **Input Ergonomics (Checkout):**
  - Numeric/telephone keyboards (`inputMode="numeric"` for 6-digit PIN code, `inputMode="tel"` for `+91` phone).
  - Proper `autoComplete` attributes (`name`, `tel`, `email`, `street-address`, `postal-code`, `address-level1`).
  - Razorpay Checkout opens cleanly in mobile-friendly modal/UPI app-intent flow (GPay/PhonePe/Paytm).

---

## 4. 3D Viewer Responsive & Scroll Behavior

| Viewport / Condition | 3D Viewer Behavior |
| :--- | :--- |
| **Desktop (`lg+`, WebGL 2)** | Side-by-side large `4:5` stage inside PDP gallery; camera preset pills below; DPR clamped `[1, 2]`; desktop GLB (`≤ 8 MB`). |
| **Tablet (`md`)** | Dedicated gallery tab/slide; DPR `[1, 1.5]`; touch orbit + pinch zoom. |
| **Mobile (`< 768 px`)** | **Click-to-load `Explore in 3D` mode** (never auto-downloads GLB on mobile page load, saving customer data & battery); **Scroll-trap prevention:** explicit `"Interact"` lock or `touch-action: pan-y` on surrounding page so users don't get stuck trying to scroll past canvas! Fullscreen inspect sheet option; mobile LOD GLB (`≤ 3.5 MB`). |
| **No WebGL / Save-Data / Low-Memory** | Seamless 2D multi-angle swipe gallery with pinch-to-zoom; 3D button hidden or explains gracefully without blocking purchase. |

---

## 5. Responsive Verification Viewports (Phase 7 QA)
- Mobile Small: `360 × 800` (common Indian Android)
- Mobile iOS: `390 × 844`
- Tablet: `768 × 1024`
- Laptop: `1280 × 720`
- Desktop: `1440 × 900`
