# RANGOLI — Admin & Store Operations Guide

## How to Add a Saree Product (Database Publish Gate)
The PostgreSQL publish-gate trigger requires products to be created cleanly in order:
1. Insert product as `status = 'draft'` with verified `hsn_code` (and `gst_rate_bps` once CA-approved).
2. Insert ≥ 1 active variant (`product_variants`) with unique `sku`, INR integer-paise `mrp_paise` / `price_paise`, and accurate `is_unique_piece` (`true` for one-of-one weaves!).
3. Upload genuine verified photos to `product-images` bucket and insert `product_images` (`verified_authentic = true`).
4. Update product `status = 'active'`.
5. Inward opening stock using `record_stock_movement(..., 'PURCHASE_IN', qty, 'Opening stock')`.

## Day-to-Day Omnichannel Inventory Rules
- **Walk-in physical store sale:** Invoke `record_stock_movement(..., 'SALE_OFFLINE', -qty, ..., external_bill_ref)`. Protected from taking stock held by active online checkouts (`RESERVED_BY_ONLINE_CHECKOUT`).
- **One-of-one sarees (`is_unique_piece = true`):** Max `1` total unit across ALL locations; online checkout caps qty at `1`.
- **Returns:** Always run physical QC inspection (`process_return_inspection`) — `'passed_restock'` adds sellable stock; `'damaged_no_restock'` logs `DAMAGE_LOSS` without inflating sellable stock.
- **Transfers:** Use `transfer_stock` (deadlock-safe paired `TRANSFER_OUT` + `TRANSFER_IN`).

## Supplying 3D Saree Assets
Follow `docs/phase-6/ASSET_PIPELINE.md`:
1. Export self-contained Draco + KTX2 `.glb` files (Desktop ≤ 8 MB, Mobile ≤ 3.5 MB) + matched WebP poster (≤ 120 KB).
2. Validate locally with **`npm run assets:validate <folder>`**.
3. Upload under immutable versioned path `catalog-3d/products/{product_id}/v{n}/` and set `has_3d = true`, `glb_url`, `glb_mobile_url`, `poster_3d_url`.

*(Note: Full `/admin` operational CRUD UI is planned post-staging; `/admin` currently enforces strict server-side RBAC.)*
