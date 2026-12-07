import { getAuthHeaders } from '../../lib/authToken';
import type {
  PregnancyStageTag,
  ShopAdminStatus,
  ShopCatalogStatus,
  ShopCategory,
  ShopProduct,
  ShopProductFilterParams,
  ShopWishlistItem,
} from '../../shared/types/shop';

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const headers: Record<string, string> = {
    ...authHeaders,
    ...((options.headers as Record<string, string>) || {}),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const passcode = sessionStorage.getItem('mhc_shop_admin_passcode');
  if (passcode) {
    headers['x-shop-admin-passcode'] = passcode;
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let parsed: unknown = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { error: text || `Request failed (${res.status})` };
  }
  if (!res.ok) {
    const errMsg =
      typeof parsed === 'object' && parsed !== null && 'error' in parsed
        ? String((parsed as { error: unknown }).error)
        : `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }
  return parsed as T;
}

export const shopApi = {
  getCatalogStatus: () =>
    apiRequest<{ database: ShopCatalogStatus }>('/api/shop/integrations'),

  getCategories: () => apiRequest<{ categories: ShopCategory[] }>('/api/shop/categories'),

  getProducts: (params: ShopProductFilterParams = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== 'all') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    if (params.brand && params.brand !== 'all') qs.set('brand', params.brand);
    if (params.productType && params.productType !== 'all') qs.set('productType', params.productType);
    if (params.minPrice !== undefined) qs.set('minPrice', String(params.minPrice));
    if (params.maxPrice !== undefined) qs.set('maxPrice', String(params.maxPrice));
    if (params.popularOnly) qs.set('popular', 'true');
    if (params.featuredOnly) qs.set('featured', 'true');
    if (params.recommendedOnly) qs.set('recommended', 'true');
    if (params.stage) qs.set('stage', params.stage);
    if (params.sort) qs.set('sort', params.sort);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<{ products: ShopProduct[] }>(`/api/shop/products${suffix}`);
  },

  getProductDetail: (idOrSlug: string) =>
    apiRequest<{ product: ShopProduct; related: ShopProduct[] }>(
      `/api/shop/products/${encodeURIComponent(idOrSlug)}`,
    ),

  // Saved / Bookmarked recommendations
  getWishlist: () => apiRequest<{ wishlist: ShopWishlistItem[] }>('/api/shop/wishlist'),

  toggleWishlist: (productId: string) =>
    apiRequest<{ saved: boolean; wishlist: ShopWishlistItem[] }>('/api/shop/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    }),

  // Admin Catalogue Management
  getAdminStatus: () => apiRequest<ShopAdminStatus>('/api/shop/admin/status'),

  claimAdmin: () =>
    apiRequest<{ ok: boolean; isAdmin: boolean }>('/api/shop/admin/claim', { method: 'POST' }),

  loginAdminWithPasscode: (passcode: string) =>
    apiRequest<{ ok: boolean; isAdmin: boolean }>('/api/shop/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  adminGetProducts: () => apiRequest<{ products: ShopProduct[] }>('/api/shop/admin/products'),

  adminSaveCategory: (payload: {
    id?: string;
    name: string;
    slug?: string;
    tagline: string;
    description: string;
    imageUrl?: string;
    accentTheme?: ShopCategory['accentTheme'];
    displayOrder?: number;
  }) =>
    apiRequest<{ category: ShopCategory }>('/api/shop/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminCreateProduct: (payload: {
    categoryId: string;
    name: string;
    brand: string;
    productType: string;
    shortDescription: string;
    description: string;
    verifiedPriceInr: number | null;
    priceNote: string;
    amazonUrl: string | null;
    flipkartUrl: string | null;
    images: string[];
    specifications: Record<string, string>;
    ingredientsOrMaterials: string;
    intendedUse: string;
    safetyWarnings: string;
    medicalDisclaimerRequired: boolean;
    pregnancyStages: PregnancyStageTag[];
    popularityScore: number;
    isFeatured: boolean;
    isPopular: boolean;
    isRecommended: boolean;
  }) =>
    apiRequest<{ product: ShopProduct }>('/api/shop/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateProduct: (id: string, patch: Partial<ShopProduct>) =>
    apiRequest<{ product: ShopProduct }>(`/api/shop/admin/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  adminDeleteProduct: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/shop/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminUploadImage: (fileName: string, base64: string) =>
    apiRequest<{ url: string }>('/api/shop/admin/upload-image', {
      method: 'POST',
      body: JSON.stringify({ fileName, base64 }),
    }),
};
