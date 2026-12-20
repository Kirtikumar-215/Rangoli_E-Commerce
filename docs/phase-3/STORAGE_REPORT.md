# Storage Report — RANGOLI (Phase 3)

**Last Updated:** 2026-12-19  
**Migration:** `supabase/migrations/20261219000700_storage_buckets.sql`  
**Validation Helper:** `src/lib/validation/storage.ts`

---

## 1. Bucket Configuration & Policies

| Bucket ID | Visibility | Max File Size | Allowed MIME Types | Write / Replace / Delete Access |
| :--- | :---: | :---: | :--- | :--- |
| `product-images` | Public Read | `10 MB` | `image/jpeg`, `image/png`, `image/webp`, `image/avif` | `admin`, `super_admin` only |
| `collection-images` | Public Read | `10 MB` | `image/jpeg`, `image/png`, `image/webp`, `image/avif` | `admin`, `super_admin` only |
| `brand-assets` | Public Read | `5 MB` | `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/svg+xml` | `admin`, `super_admin` only *(no untrusted public SVG uploads)* |
| `private-admin-assets` | **Private** | `25 MB` | `application/pdf`, `text/csv`, `application/json` | `inventory_manager`, `admin`, `super_admin` only |

---

## 2. Naming Convention & Upload Hygiene
- `buildSafeStoragePath()` produces deterministic, immutable, cache-busted, traversal-safe keys:
  ```text
  products/{entity_id}/v{n}/{sanitized-name}.{ext}
  collections/{entity_id}/v{n}/{sanitized-name}.{ext}
  brand/{entity_id}/v{n}/{sanitized-name}.{ext}
  admin/{entity_id}/v{n}/{sanitized-name}.{ext}
  ```
- Rejects `..`, `/`, `\`, disallowed MIME types (e.g., SVG inside `product-images`), and oversized payloads before any upload call.
- Replacement policy: upload to incremented `v{n+1}/` path rather than overwriting in-place so CDN `immutable` caching never serves stale saree photos; delete orphaned old versions via Admin cleanup workflow in Phase 6.
- Cloud HTTP Storage upload/signed-URL execution tests remain pending authorized Supabase credentials.
