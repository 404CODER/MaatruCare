import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  CatalogSortOption,
  PregnancyStageTag,
  ShopCatalogStatus,
  ShopCategory,
  ShopProduct,
  ShopProductFilterParams,
  ShopWishlistItem,
} from '../shared/types/shop.ts';
import { SEED_SHOP_CATEGORIES, SEED_SHOP_PRODUCTS } from './shopSeed.ts';
import { getSupabaseClient, resolveSupabaseConfig } from './supabase.ts';

function isSupabaseConfigured(): boolean {
  const cfg = resolveSupabaseConfig();
  return Boolean(cfg.url && cfg.apiKey);
}

function getSupabaseAdmin(accessToken?: string) {
  return getSupabaseClient(accessToken);
}

interface ShopLocalStore {
  schemaVersion: number;
  categories: ShopCategory[];
  products: ShopProduct[];
  wishlist: ShopWishlistItem[];
  adminOwnerUid: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'shop-store.json');
export const SHOP_IMAGES_DIR = path.join(DATA_DIR, 'shop-images');

const CURRENT_SCHEMA_VERSION = 2;

const SHOP_TABLES = ['shop_categories', 'shop_products', 'shop_wishlist_items'] as const;

let memoryCache: ShopLocalStore | null = null;
let lastSupabaseBootSync = 0;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SHOP_IMAGES_DIR)) fs.mkdirSync(SHOP_IMAGES_DIR, { recursive: true });
}

function createFreshStore(existingWishlist: ShopWishlistItem[] = [], existingAdminUid: string | null = null): ShopLocalStore {
  const validProductIds = new Set(SEED_SHOP_PRODUCTS.map((p) => p.id));
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    categories: JSON.parse(JSON.stringify(SEED_SHOP_CATEGORIES)) as ShopCategory[],
    products: JSON.parse(JSON.stringify(SEED_SHOP_PRODUCTS)) as ShopProduct[],
    wishlist: existingWishlist.filter((w) => validProductIds.has(w.productId)),
    adminOwnerUid: existingAdminUid,
  };
}

function saveStore(store: ShopLocalStore) {
  ensureDirs();
  memoryCache = store;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist shop-store.json:', err);
  }
}

function loadStore(): ShopLocalStore {
  if (memoryCache) return memoryCache;
  ensureDirs();

  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<ShopLocalStore> & {
        schemaVersion?: number;
      };

      // If upgrading from legacy e-commerce v1 store, replace old catalog cleanly with v2 verified products
      if (raw.schemaVersion === CURRENT_SCHEMA_VERSION && Array.isArray(raw.products) && Array.isArray(raw.categories)) {
        const store: ShopLocalStore = {
          schemaVersion: CURRENT_SCHEMA_VERSION,
          categories: raw.categories,
          products: raw.products,
          wishlist: Array.isArray(raw.wishlist) ? raw.wishlist : [],
          adminOwnerUid: raw.adminOwnerUid || null,
        };
        memoryCache = store;
        return store;
      }

      const upgraded = createFreshStore(
        Array.isArray(raw.wishlist) ? raw.wishlist : [],
        raw.adminOwnerUid || null,
      );
      saveStore(upgraded);
      return upgraded;
    } catch {
      const fresh = createFreshStore();
      saveStore(fresh);
      return fresh;
    }
  }

  const fresh = createFreshStore();
  saveStore(fresh);
  return fresh;
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function categoryToRow(c: ShopCategory) {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline,
    description: c.description,
    image_url: c.imageUrl,
    accent_theme: c.accentTheme,
    display_order: c.displayOrder,
  };
}

function rowToCategory(row: Record<string, unknown>): ShopCategory {
  const theme = String(row.accent_theme || 'pink');
  const accentTheme: ShopCategory['accentTheme'] =
    theme === 'lavender' || theme === 'blue' || theme === 'mint' ? theme : 'pink';
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    tagline: String(row.tagline || ''),
    description: String(row.description || ''),
    imageUrl: String(row.image_url || ''),
    accentTheme,
    displayOrder: Number(row.display_order || 0),
  };
}

function productToRow(p: ShopProduct) {
  return {
    id: p.id,
    slug: p.slug,
    category_id: p.categoryId,
    category_slug: p.categorySlug,
    name: p.name,
    brand: p.brand,
    product_type: p.productType,
    short_description: p.shortDescription,
    description: p.description,
    verified_price_inr: p.verifiedPriceInr,
    price_note: p.priceNote,
    amazon_url: p.amazonUrl,
    flipkart_url: p.flipkartUrl,
    images: p.images,
    specifications: p.specifications,
    ingredients_or_materials: p.ingredientsOrMaterials,
    intended_use: p.intendedUse,
    safety_warnings: p.safetyWarnings,
    medical_disclaimer_required: p.medicalDisclaimerRequired,
    pregnancy_stages: p.pregnancyStages,
    popularity_score: p.popularityScore,
    is_featured: p.isFeatured,
    is_popular: p.isPopular,
    is_recommended: p.isRecommended,
    is_active: p.isActive,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

function rowToProduct(row: Record<string, unknown>): ShopProduct {
  const rawPrice = row.verified_price_inr;
  const verifiedPriceInr =
    rawPrice === null || rawPrice === undefined || rawPrice === ''
      ? null
      : Number(rawPrice);

  const stagesRaw = Array.isArray(row.pregnancy_stages) ? row.pregnancy_stages : [];
  const pregnancyStages = stagesRaw.filter(
    (s): s is PregnancyStageTag =>
      s === 'early' || s === 'middle' || s === 'late' || s === 'postpartum',
  );

  return {
    id: String(row.id),
    slug: String(row.slug),
    categoryId: String(row.category_id),
    categorySlug: String(row.category_slug),
    name: String(row.name),
    brand: String(row.brand),
    productType: String(row.product_type),
    shortDescription: String(row.short_description || ''),
    description: String(row.description || ''),
    verifiedPriceInr:
      verifiedPriceInr !== null && Number.isFinite(verifiedPriceInr) ? verifiedPriceInr : null,
    priceNote: String(row.price_note || 'View latest price'),
    amazonUrl: row.amazon_url ? String(row.amazon_url) : null,
    flipkartUrl: row.flipkart_url ? String(row.flipkart_url) : null,
    images: Array.isArray(row.images) ? row.images.map(String) : [],
    specifications:
      row.specifications && typeof row.specifications === 'object'
        ? (row.specifications as Record<string, string>)
        : {},
    ingredientsOrMaterials: String(row.ingredients_or_materials || ''),
    intendedUse: String(row.intended_use || ''),
    safetyWarnings: String(row.safety_warnings || ''),
    medicalDisclaimerRequired: Boolean(row.medical_disclaimer_required),
    pregnancyStages,
    popularityScore: Number(row.popularity_score || 0),
    isFeatured: Boolean(row.is_featured),
    isPopular: Boolean(row.is_popular),
    isRecommended: Boolean(row.is_recommended),
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export async function checkShopSupabaseTables(): Promise<ShopCatalogStatus> {
  if (!isSupabaseConfigured()) {
    return {
      supabaseConfigured: false,
      supabaseReachable: false,
      supabaseTablesReady: false,
      missingTables: [...SHOP_TABLES],
    };
  }
  const sb = getSupabaseAdmin();
  if (!sb) {
    return {
      supabaseConfigured: true,
      supabaseReachable: false,
      supabaseTablesReady: false,
      missingTables: [...SHOP_TABLES],
    };
  }

  const missing: string[] = [];
  let anyReachable = false;
  for (const tbl of SHOP_TABLES) {
    const probeCol =
      tbl === 'shop_categories'
        ? 'id,slug,name'
        : tbl === 'shop_products'
          ? 'id,slug,verified_price_inr,amazon_url,flipkart_url,is_popular'
          : 'id,owner_uid,product_id';
    const { error } = await sb.from(tbl).select(probeCol).limit(1);
    if (!error) {
      anyReachable = true;
    } else if (
      error.code === '42P01' ||
      error.code === '42703' ||
      error.code === 'PGRST205' ||
      /does not exist|schema cache/i.test(error.message)
    ) {
      missing.push(tbl);
    }
  }

  return {
    supabaseConfigured: true,
    supabaseReachable: anyReachable || missing.length < SHOP_TABLES.length,
    supabaseTablesReady: missing.length === 0,
    missingTables: missing,
  };
}

export async function syncCatalogWithSupabaseIfReady(): Promise<void> {
  const now = Date.now();
  if (now - lastSupabaseBootSync < 60_000) return;
  lastSupabaseBootSync = now;

  try {
    const status = await checkShopSupabaseTables();
    if (!status.supabaseTablesReady) return;
    const sb = getSupabaseAdmin();
    if (!sb) return;

    const store = loadStore();

    // Sync categories
    const { data: catData } = await sb.from('shop_categories').select('*').order('display_order');
    if (catData && catData.length > 0) {
      const existingIds = new Set(catData.map((r) => String(r.id)));
      const hasCurrentCategories = store.categories.every((c) => existingIds.has(c.id));
      if (!hasCurrentCategories) {
        await sb.from('shop_categories').upsert(store.categories.map(categoryToRow), { onConflict: 'id' });
      } else {
        store.categories = catData.map((r) => rowToCategory(r as Record<string, unknown>));
      }
    } else {
      await sb.from('shop_categories').upsert(store.categories.map(categoryToRow), { onConflict: 'id' });
    }

    // Sync products: if Supabase still has legacy seed items or is empty, upsert v2 real catalogue
    const { data: prodData } = await sb.from('shop_products').select('*');
    if (prodData && prodData.length > 0) {
      const dbIds = new Set(prodData.map((r) => String(r.id)));
      const hasV2Seed = dbIds.has('prod-folvite-5mg') && dbIds.has('prod-omron-hem7120-bp');
      if (!hasV2Seed) {
        // Legacy v1 rows in DB: deactivate legacy rows and upsert v2 verified products
        const legacyIds = prodData.map((r) => String(r.id)).filter((id) => !store.products.some((p) => p.id === id));
        if (legacyIds.length > 0) {
          await sb.from('shop_products').update({ is_active: false }).in('id', legacyIds);
        }
        await sb.from('shop_products').upsert(store.products.map(productToRow), { onConflict: 'id' });
      } else {
        store.products = prodData.map((r) => rowToProduct(r as Record<string, unknown>));
      }
    } else {
      await sb.from('shop_products').upsert(store.products.map(productToRow), { onConflict: 'id' });
    }

    saveStore(store);
  } catch (err) {
    console.warn('Supabase catalog sync warning:', err);
  }
}

export async function listCategories(): Promise<ShopCategory[]> {
  await syncCatalogWithSupabaseIfReady();
  const store = loadStore();
  const counts = new Map<string, number>();
  for (const p of store.products) {
    if (!p.isActive) continue;
    counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1);
  }
  return [...store.categories]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((c) => ({ ...c, productCount: counts.get(c.id) || 0 }));
}

export async function listProducts(filters: ShopProductFilterParams = {}): Promise<ShopProduct[]> {
  await syncCatalogWithSupabaseIfReady();
  const store = loadStore();
  const catNameById = new Map(store.categories.map((c) => [c.id, c.name]));

  let items = store.products
    .filter((p) => (filters.includeInactive ? true : p.isActive))
    .map((p) => ({
      ...p,
      categoryName: catNameById.get(p.categoryId) || p.categorySlug,
    }));

  if (filters.category && filters.category !== 'all') {
    items = items.filter((p) => p.categorySlug === filters.category || p.categoryId === filters.category);
  }
  if (filters.brand && filters.brand !== 'all') {
    const b = filters.brand.toLowerCase();
    items = items.filter((p) => p.brand.toLowerCase() === b);
  }
  if (filters.productType && filters.productType !== 'all') {
    const pt = filters.productType.toLowerCase();
    items = items.filter((p) => p.productType.toLowerCase() === pt);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.productType.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categorySlug.toLowerCase().includes(q),
    );
  }
  if (typeof filters.minPrice === 'number' && Number.isFinite(filters.minPrice)) {
    items = items.filter(
      (p) => p.verifiedPriceInr !== null && p.verifiedPriceInr >= filters.minPrice!,
    );
  }
  if (typeof filters.maxPrice === 'number' && Number.isFinite(filters.maxPrice)) {
    items = items.filter(
      (p) => p.verifiedPriceInr !== null && p.verifiedPriceInr <= filters.maxPrice!,
    );
  }
  if (filters.popularOnly) {
    items = items.filter((p) => p.isPopular);
  }
  if (filters.featuredOnly) {
    items = items.filter((p) => p.isFeatured);
  }
  if (filters.recommendedOnly) {
    items = items.filter((p) => p.isRecommended);
  }
  if (filters.stage) {
    items = items.filter((p) => p.pregnancyStages.includes(filters.stage!));
  }

  const sort: CatalogSortOption = filters.sort || 'popular';
  items.sort((a, b) => {
    if (sort === 'price_asc') {
      const pa = a.verifiedPriceInr ?? Number.POSITIVE_INFINITY;
      const pb = b.verifiedPriceInr ?? Number.POSITIVE_INFINITY;
      return pa - pb || b.popularityScore - a.popularityScore;
    }
    if (sort === 'price_desc') {
      const pa = a.verifiedPriceInr ?? -1;
      const pb = b.verifiedPriceInr ?? -1;
      return pb - pa || b.popularityScore - a.popularityScore;
    }
    if (sort === 'newest') {
      return b.createdAt.localeCompare(a.createdAt);
    }
    // 'popular'
    return (
      Number(b.isPopular) - Number(a.isPopular) ||
      b.popularityScore - a.popularityScore ||
      Number(b.isFeatured) - Number(a.isFeatured)
    );
  });

  return items;
}

export async function getProductByIdOrSlug(idOrSlug: string): Promise<ShopProduct | null> {
  await syncCatalogWithSupabaseIfReady();
  const store = loadStore();
  const found = store.products.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  if (!found) return null;
  const cat = store.categories.find((c) => c.id === found.categoryId);
  return {
    ...found,
    categoryName: cat?.name || found.categorySlug,
  };
}

export async function listWishlist(
  ownerUid: string,
  accessToken?: string,
): Promise<ShopWishlistItem[]> {
  const store = loadStore();
  let items: ShopWishlistItem[] = [];

  const status = await checkShopSupabaseTables();
  if (status.supabaseTablesReady) {
    const sb = getSupabaseAdmin(accessToken);
    if (sb) {
      const { data } = await sb
        .from('shop_wishlist_items')
        .select('*')
        .eq('owner_uid', ownerUid)
        .order('created_at', { ascending: false });
      if (data) {
        items = data.map((r) => ({
          id: String(r.id),
          ownerUid: String(r.owner_uid),
          productId: String(r.product_id),
          createdAt: String(r.created_at),
        }));
      }
    }
  } else {
    items = store.wishlist.filter((w) => w.ownerUid === ownerUid);
  }

  const prodById = new Map(store.products.map((p) => [p.id, p]));
  const catById = new Map(store.categories.map((c) => [c.id, c.name]));

  return items
    .map((w) => {
      const p = prodById.get(w.productId);
      if (!p || !p.isActive) return null;
      return {
        ...w,
        product: { ...p, categoryName: catById.get(p.categoryId) || p.categorySlug },
      };
    })
    .filter(Boolean) as ShopWishlistItem[];
}

export async function toggleWishlist(
  ownerUid: string,
  productId: string,
  accessToken?: string,
): Promise<{ saved: boolean; wishlist: ShopWishlistItem[] }> {
  const store = loadStore();
  const prod = store.products.find((p) => p.id === productId && p.isActive);
  if (!prod) throw new Error('Product not found.');

  const existingIdx = store.wishlist.findIndex(
    (w) => w.ownerUid === ownerUid && w.productId === productId,
  );

  let saved = false;
  const status = await checkShopSupabaseTables();
  const sb = status.supabaseTablesReady ? getSupabaseAdmin(accessToken) : null;

  if (existingIdx >= 0) {
    const removed = store.wishlist[existingIdx];
    store.wishlist.splice(existingIdx, 1);
    saved = false;
    if (sb) {
      await sb.from('shop_wishlist_items').delete().eq('id', removed.id);
    }
  } else {
    const entry: ShopWishlistItem = {
      id: `wish-${crypto.randomUUID().slice(0, 12)}`,
      ownerUid,
      productId,
      createdAt: new Date().toISOString(),
    };
    store.wishlist.unshift(entry);
    saved = true;
    if (sb) {
      await sb.from('shop_wishlist_items').upsert({
        id: entry.id,
        owner_uid: entry.ownerUid,
        product_id: entry.productId,
        created_at: entry.createdAt,
      });
    }
  }

  saveStore(store);
  return { saved, wishlist: await listWishlist(ownerUid, accessToken) };
}

// ---------------------------------------------------------------------------
// Admin Catalogue Management (Categories & Recommended Products Only)
// ---------------------------------------------------------------------------

export function getShopAdminUid(): string | null {
  return loadStore().adminOwnerUid;
}

export function claimShopAdminUid(uid: string): string {
  const store = loadStore();
  if (!store.adminOwnerUid) {
    store.adminOwnerUid = uid;
    saveStore(store);
  }
  return store.adminOwnerUid;
}

export async function upsertCategory(input: {
  id?: string;
  name: string;
  slug?: string;
  tagline: string;
  description: string;
  imageUrl?: string;
  accentTheme?: ShopCategory['accentTheme'];
  displayOrder?: number;
}): Promise<ShopCategory> {
  const store = loadStore();
  const id = input.id?.trim() || `cat-${slugifyText(input.name)}`;
  const existing = store.categories.find((c) => c.id === id);
  const category: ShopCategory = {
    id,
    slug: input.slug ? slugifyText(input.slug) : existing?.slug || slugifyText(input.name),
    name: input.name.trim(),
    tagline: input.tagline.trim(),
    description: input.description.trim(),
    imageUrl: input.imageUrl?.trim() || existing?.imageUrl || '/src/assets/images/cat_pregnancy_essentials_1796530824831.jpg',
    accentTheme: input.accentTheme || existing?.accentTheme || 'pink',
    displayOrder:
      typeof input.displayOrder === 'number'
        ? input.displayOrder
        : existing?.displayOrder ?? store.categories.length + 1,
  };

  if (existing) {
    store.categories = store.categories.map((c) => (c.id === id ? category : c));
  } else {
    store.categories.push(category);
  }
  saveStore(store);

  const status = await checkShopSupabaseTables();
  if (status.supabaseTablesReady) {
    await getSupabaseAdmin()
      ?.from('shop_categories')
      .upsert(categoryToRow(category), { onConflict: 'id' });
  }
  return category;
}

export async function createProduct(
  input: Omit<ShopProduct, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'categorySlug'> & {
    slug?: string;
  },
): Promise<ShopProduct> {
  const store = loadStore();
  const category = store.categories.find(
    (c) => c.id === input.categoryId || c.slug === input.categoryId,
  );
  if (!category) throw new Error('Selected category does not exist.');

  const now = new Date().toISOString();
  const baseSlug = slugifyText(input.slug || input.name) || `product-${Date.now()}`;
  const uniqueSlug = store.products.some((p) => p.slug === baseSlug)
    ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`
    : baseSlug;

  const product: ShopProduct = {
    id: `prod-${crypto.randomUUID().slice(0, 10)}`,
    slug: uniqueSlug,
    categoryId: category.id,
    categorySlug: category.slug,
    categoryName: category.name,
    name: input.name.trim(),
    brand: input.brand.trim(),
    productType: input.productType.trim(),
    shortDescription: input.shortDescription.trim(),
    description: input.description.trim(),
    verifiedPriceInr: input.verifiedPriceInr,
    priceNote: input.priceNote.trim() || 'View latest price',
    amazonUrl: input.amazonUrl,
    flipkartUrl: input.flipkartUrl,
    images:
      input.images && input.images.length > 0
        ? input.images
        : [category.imageUrl],
    specifications: input.specifications || {},
    ingredientsOrMaterials: input.ingredientsOrMaterials.trim(),
    intendedUse: input.intendedUse.trim(),
    safetyWarnings: input.safetyWarnings.trim(),
    medicalDisclaimerRequired: Boolean(input.medicalDisclaimerRequired),
    pregnancyStages: input.pregnancyStages || [],
    popularityScore: Number(input.popularityScore || 80),
    isFeatured: Boolean(input.isFeatured),
    isPopular: Boolean(input.isPopular),
    isRecommended: Boolean(input.isRecommended),
    isActive: input.isActive === undefined ? true : Boolean(input.isActive),
    createdAt: now,
    updatedAt: now,
  };

  store.products.unshift(product);
  saveStore(store);

  const status = await checkShopSupabaseTables();
  if (status.supabaseTablesReady) {
    await getSupabaseAdmin()?.from('shop_products').upsert(productToRow(product), { onConflict: 'id' });
  }
  return product;
}

export async function updateProduct(
  productId: string,
  patch: Partial<ShopProduct>,
): Promise<ShopProduct> {
  const store = loadStore();
  const idx = store.products.findIndex((p) => p.id === productId);
  if (idx < 0) throw new Error('Product not found.');

  const current = store.products[idx];
  let category = store.categories.find((c) => c.id === current.categoryId);
  if (patch.categoryId) {
    const nextCat = store.categories.find(
      (c) => c.id === patch.categoryId || c.slug === patch.categoryId,
    );
    if (!nextCat) throw new Error('Category not found.');
    category = nextCat;
  }

  const updated: ShopProduct = {
    ...current,
    ...patch,
    id: current.id,
    slug: patch.slug ? slugifyText(patch.slug) : current.slug,
    categoryId: category?.id || current.categoryId,
    categorySlug: category?.slug || current.categorySlug,
    categoryName: category?.name || current.categoryName,
    updatedAt: new Date().toISOString(),
  };

  store.products[idx] = updated;
  saveStore(store);

  const status = await checkShopSupabaseTables();
  if (status.supabaseTablesReady) {
    await getSupabaseAdmin()?.from('shop_products').upsert(productToRow(updated), { onConflict: 'id' });
  }
  return updated;
}

export async function deleteProduct(productId: string): Promise<void> {
  const store = loadStore();
  const idx = store.products.findIndex((p) => p.id === productId);
  if (idx < 0) throw new Error('Product not found.');

  store.products.splice(idx, 1);
  store.wishlist = store.wishlist.filter((w) => w.productId !== productId);
  saveStore(store);

  const status = await checkShopSupabaseTables();
  if (status.supabaseTablesReady) {
    await getSupabaseAdmin()?.from('shop_products').delete().eq('id', productId);
  }
}

export function getShopImageFilePath(fileName: string): string {
  return path.join(SHOP_IMAGES_DIR, path.basename(fileName));
}
