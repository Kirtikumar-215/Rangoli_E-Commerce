export interface SareeCategory {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  image: string;
  alt: string;
  href: string;
  isTemporaryAsset: true;
}

export interface SareeCollection {
  id: string;
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  image: string;
  alt: string;
  href: string;
  isTemporaryAsset: true;
}

export type StockStatusLabel = 'in_stock' | 'low_stock' | 'sold_out' | 'preview';
export type AvailabilityStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type DataSourceMode = 'supabase' | 'preview';
export type CatalogueSortOption = 'featured' | 'newest' | 'price_asc' | 'price_desc';

export interface SampleProduct {
  id: string;
  slug: string;
  name: string;
  categoryLabel: string;
  fabricLabel: string;
  colorName: string;
  colorHex: string;
  mrpPaise: number;
  pricePaise: number;
  image: string;
  alt: string;
  has3DTeaser: boolean;
  isSamplePreview: true;
  isTemporaryAsset: true;
  stockStatus: StockStatusLabel;
  weaveNote: string;
}

export interface StorefrontImage {
  id: string;
  url: string;
  alt: string;
  shotType: 'full_drape' | 'pallu' | 'border' | 'blouse' | 'macro' | 'detail' | 'model';
  variantId: string | null;
  isPrimary: boolean;
  isTemporaryPreview: boolean;
}

export interface StorefrontVariant {
  id: string;
  productId: string;
  sku: string;
  colorName: string;
  colorHex: string;
  finishLabel: string | null;
  mrpPaise: number;
  pricePaise: number;
  isUniquePiece: boolean;
  availability: AvailabilityStatus;
  inStoreAvailable: boolean;
  /** Optional safe upper cap for UI quantity stepper (1 for unique, 0 for out_of_stock). */
  maxOrderQuantity: number;
}

export interface StorefrontProduct {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  collectionSlugs: string[];
  description: string;
  fabric: string;
  weaveType: string | null;
  originRegion: string | null;
  workType: string | null;
  occasion: string | null;
  lengthMeters: number | null;
  blouseIncluded: boolean;
  blouseNotes: string | null;
  careInstructions: string | null;
  hsnCode: string | null;
  has3D: boolean;
  glbUrl: string | null;
  poster3dUrl: string | null;
  featured: boolean;
  publishedAt: string | null;
  variants: StorefrontVariant[];
  images: StorefrontImage[];
  isSamplePreview: boolean;
  source: DataSourceMode;
}

export interface CatalogueFilterState {
  q?: string;
  category?: string;
  collection?: string;
  fabric?: string;
  color?: string;
  occasion?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: 'in_stock' | 'all';
  has3d?: boolean;
  sort?: CatalogueSortOption;
  page?: number;
  pageSize?: number;
}

export interface CatalogueFacets {
  categories: Array<{ slug: string; name: string }>;
  collections: Array<{ slug: string; name: string }>;
  fabrics: string[];
  colors: string[];
  occasions: string[];
}

export interface CatalogueResult {
  source: DataSourceMode;
  items: StorefrontProduct[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: CatalogueFacets;
  error: string | null;
}

export interface CartRefItem {
  productId: string;
  productSlug: string;
  variantId: string;
  quantity: number;
}

export interface ValidatedCartLine {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  sku: string;
  colorName: string;
  imageUrl: string;
  imageAlt: string;
  unitPricePaise: number;
  mrpPaise: number;
  requestedQuantity: number;
  allowedQuantity: number;
  lineSubtotalPaise: number;
  isUniquePiece: boolean;
  availability: AvailabilityStatus;
  isSamplePreview: boolean;
  adjustmentReason: string | null;
}

export interface ValidatedCartSummary {
  source: DataSourceMode;
  lines: ValidatedCartLine[];
  subtotalPaise: number;
  mrpTotalPaise: number;
  savingsPaise: number;
  itemCount: number;
  hasBlockedItems: boolean;
  hasAdjustments: boolean;
}

export interface NavItem {
  label: string;
  href: string;
  hasMegaMenu?: boolean;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}
