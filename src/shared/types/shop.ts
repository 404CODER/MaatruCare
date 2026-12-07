// Shared Types — Maternal Health Connect Pregnancy & Newborn Product Recommendation Platform

export type CategoryAccentTheme = 'pink' | 'lavender' | 'blue' | 'mint';

export type PregnancyStageTag = 'early' | 'middle' | 'late' | 'postpartum';

export type CatalogSortOption = 'popular' | 'price_asc' | 'price_desc' | 'newest';

export interface ShopCategory {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  imageUrl: string;
  accentTheme: CategoryAccentTheme;
  displayOrder: number;
  productCount?: number;
}

export interface ShopProduct {
  id: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  categoryName?: string;
  name: string;
  brand: string;
  productType: string;
  shortDescription: string;
  description: string;
  /** Verified INR selling/approx price if confirmed; null displays "View latest price". */
  verifiedPriceInr: number | null;
  priceNote: string;
  /** Direct verified Amazon India product page URL, or null if unavailable on Amazon.in */
  amazonUrl: string | null;
  /** Direct verified Flipkart product page URL, or null if unavailable on Flipkart */
  flipkartUrl: string | null;
  images: string[];
  specifications: Record<string, string>;
  ingredientsOrMaterials: string;
  intendedUse: string;
  safetyWarnings: string;
  /** True for medicines, prenatal supplements, and specialized maternal nutrition drinks. */
  medicalDisclaimerRequired: boolean;
  pregnancyStages: PregnancyStageTag[];
  popularityScore: number;
  isFeatured: boolean;
  isPopular: boolean;
  isRecommended: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShopWishlistItem {
  id: string;
  ownerUid: string;
  productId: string;
  createdAt: string;
  product?: ShopProduct;
}

export interface ShopProductFilterParams {
  category?: string;
  search?: string;
  brand?: string;
  productType?: string;
  minPrice?: number;
  maxPrice?: number;
  popularOnly?: boolean;
  featuredOnly?: boolean;
  recommendedOnly?: boolean;
  stage?: PregnancyStageTag;
  sort?: CatalogSortOption;
  includeInactive?: boolean;
}

export interface ShopCatalogStatus {
  supabaseConfigured: boolean;
  supabaseReachable: boolean;
  supabaseTablesReady: boolean;
  missingTables: string[];
}

export interface ShopAdminStatus {
  adminConfigured: boolean;
  isAdmin: boolean;
  adminUid: string | null;
  tableReady?: boolean;
  currentUserUid?: string | null;
  authMode?: 'supabase_allowlist';
}
