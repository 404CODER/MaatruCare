import crypto from 'node:crypto';
import fs from 'node:fs';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import * as shopRepo from '../db/shopRepo.ts';
import { getSupabaseClient } from '../db/supabase.ts';
import { type AuthRequest, requireAuth } from '../middleware/auth.ts';
import type { CatalogSortOption, PregnancyStageTag } from '../shared/types/shop.ts';

function isValidImagePath(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/api/shop/images/') || url.startsWith('/src/assets/images/') || url.startsWith('/assets/')) {
    return !url.includes('..');
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateMarketplaceUrl(raw: unknown, allowedHostSuffix: 'amazon.in' | 'flipkart.com'): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      throw new Error(`URL must use HTTPS (${allowedHostSuffix})`);
    }
    const host = parsed.hostname.toLowerCase();
    if (host !== allowedHostSuffix && !host.endsWith(`.${allowedHostSuffix}`) && host !== `www.${allowedHostSuffix}`) {
      throw new Error(`URL host must be on ${allowedHostSuffix}`);
    }
    return parsed.toString();
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : `Invalid ${allowedHostSuffix} URL`);
  }
}

function isUserShopAdmin(req: AuthRequest): boolean {
  const uid = req.user?.uid;
  if (!uid) return false;
  const adminUid = shopRepo.getShopAdminUid();
  if (adminUid && adminUid === uid) return true;
  const envPass = process.env.SHOP_ADMIN_PASSCODE?.trim();
  const headerPass = req.header('x-shop-admin-passcode')?.trim();
  if (envPass && headerPass && envPass.length === headerPass.length) {
    return crypto.timingSafeEqual(Buffer.from(envPass), Buffer.from(headerPass));
  }
  return false;
}

function requireShopAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user?.uid) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!isUserShopAdmin(req)) {
    res.status(403).json({
      error: 'Catalogue Manager access required. Claim catalogue access or unlock with your admin passcode.',
    });
    return;
  }
  next();
}

export function createShopRouter(): Router {
  const router = express.Router();

  // Serve locally stored product images (uploaded via admin manager)
  router.get('/images/:fileName', (req: Request, res: Response) => {
    const safeName = String(req.params.fileName).replace(/[^a-zA-Z0-9._-]/g, '');
    if (!safeName) {
      res.status(404).end();
      return;
    }
    const filePath = shopRepo.getShopImageFilePath(safeName);
    if (!fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    const ext = safeName.split('.').pop()?.toLowerCase();
    const mime =
      ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'svg'
            ? 'image/svg+xml'
            : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  });

  // Catalog database integration status
  router.get('/integrations', async (_req: Request, res: Response) => {
    try {
      const db = await shopRepo.checkShopSupabaseTables();
      res.json({ database: db });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Status check failed' });
    }
  });

  // Categories
  router.get('/categories', async (_req: Request, res: Response) => {
    try {
      const categories = await shopRepo.listCategories();
      res.json({ categories });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load categories' });
    }
  });

  // Product Recommendations & Discovery (with filters + sorting)
  router.get('/products', async (req: Request, res: Response) => {
    try {
      const stageRaw = typeof req.query.stage === 'string' ? req.query.stage : undefined;
      const stage: PregnancyStageTag | undefined =
        stageRaw === 'early' || stageRaw === 'middle' || stageRaw === 'late' || stageRaw === 'postpartum'
          ? stageRaw
          : undefined;

      const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : undefined;
      const sort: CatalogSortOption | undefined =
        sortRaw === 'popular' || sortRaw === 'price_asc' || sortRaw === 'price_desc' || sortRaw === 'newest'
          ? sortRaw
          : undefined;

      const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : undefined;
      const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : undefined;

      const products = await shopRepo.listProducts({
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        brand: typeof req.query.brand === 'string' ? req.query.brand : undefined,
        productType: typeof req.query.productType === 'string' ? req.query.productType : undefined,
        minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
        maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
        popularOnly: req.query.popular === 'true',
        featuredOnly: req.query.featured === 'true',
        recommendedOnly: req.query.recommended === 'true',
        stage,
        sort,
      });
      res.json({ products });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load products' });
    }
  });

  // Single Product Recommendation Detail
  router.get('/products/:idOrSlug', async (req: Request, res: Response) => {
    try {
      const product = await shopRepo.getProductByIdOrSlug(String(req.params.idOrSlug));
      if (!product || !product.isActive) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      const related = (await shopRepo.listProducts({ category: product.categorySlug }))
        .filter((p) => p.id !== product.id)
        .slice(0, 4);

      res.json({ product, related });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load product' });
    }
  });

  // Saved Items / Wishlist (authenticated user)
  router.get('/wishlist', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const wishlist = await shopRepo.listWishlist(req.user!.uid, req.accessToken);
      res.json({ wishlist });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load saved items' });
    }
  });

  router.post('/wishlist/toggle', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const productId = String(req.body?.productId || '').trim();
      if (!productId) {
        res.status(400).json({ error: 'productId is required.' });
        return;
      }
      const result = await shopRepo.toggleWishlist(req.user!.uid, productId, req.accessToken);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not update saved list' });
    }
  });

  // Admin Status & Access Claim
  router.get('/admin/status', async (req: AuthRequest, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice('Bearer '.length).trim();
      const sb = getSupabaseClient();
      if (token && sb) {
        try {
          const { data } = await sb.auth.getUser(token);
          if (data?.user) {
            req.user = {
              uid: data.user.id,
              email: data.user.email || `${data.user.id}@users.local`,
              name: null,
            };
          }
        } catch {
          // ignore optional auth failure on status check
        }
      }
    }
    const adminUid = shopRepo.getShopAdminUid();
    res.json({
      adminConfigured: Boolean(adminUid || process.env.SHOP_ADMIN_PASSCODE),
      isAdmin: isUserShopAdmin(req),
      adminUid: adminUid ? `${adminUid.slice(0, 6)}…` : null,
    });
  });

  router.post('/admin/claim', requireAuth, (req: AuthRequest, res: Response) => {
    const existing = shopRepo.getShopAdminUid();
    if (existing && existing !== req.user!.uid) {
      res.status(403).json({
        error: 'Catalogue Manager access is already assigned. Enter the catalogue passcode to unlock.',
      });
      return;
    }
    shopRepo.claimShopAdminUid(req.user!.uid);
    res.json({ ok: true, isAdmin: true });
  });

  router.post('/admin/login', requireAuth, (req: AuthRequest, res: Response) => {
    const passcode = String(req.body?.passcode || '').trim();
    const envPass = process.env.SHOP_ADMIN_PASSCODE?.trim();
    if (!envPass) {
      const existing = shopRepo.getShopAdminUid();
      if (!existing) {
        shopRepo.claimShopAdminUid(req.user!.uid);
        res.json({ ok: true, isAdmin: true });
        return;
      }
      res.status(400).json({
        error: 'SHOP_ADMIN_PASSCODE is not set on server. Claim access with the primary account instead.',
      });
      return;
    }
    if (passcode.length === envPass.length && crypto.timingSafeEqual(Buffer.from(passcode), Buffer.from(envPass))) {
      res.json({ ok: true, isAdmin: true });
      return;
    }
    res.status(401).json({ error: 'Invalid catalogue admin passcode.' });
  });

  // Admin Categories & Products
  router.get('/admin/products', requireAuth, requireShopAdmin, async (_req: AuthRequest, res: Response) => {
    const products = await shopRepo.listProducts({ includeInactive: true, sort: 'newest' });
    res.json({ products });
  });

  router.post('/admin/categories', requireAuth, requireShopAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const name = String(req.body?.name || '').trim();
      const tagline = String(req.body?.tagline || '').trim();
      const description = String(req.body?.description || '').trim();
      const imageUrl = req.body?.imageUrl ? String(req.body.imageUrl).trim() : undefined;
      if (!name) {
        res.status(400).json({ error: 'Category name is required.' });
        return;
      }
      if (imageUrl && !isValidImagePath(imageUrl)) {
        res.status(400).json({ error: 'Category image must be a valid local path or HTTPS URL.' });
        return;
      }
      const category = await shopRepo.upsertCategory({
        id: req.body?.id ? String(req.body.id) : undefined,
        name,
        slug: req.body?.slug ? String(req.body.slug) : undefined,
        tagline,
        description,
        imageUrl,
        accentTheme: req.body?.accentTheme,
        displayOrder: req.body?.displayOrder !== undefined ? Number(req.body.displayOrder) : undefined,
      });
      res.status(201).json({ category });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save category' });
    }
  });

  router.post('/admin/products', requireAuth, requireShopAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const name = String(body.name || '').trim();
      const brand = String(body.brand || '').trim();
      const categoryId = String(body.categoryId || '').trim();
      const productType = String(body.productType || '').trim();
      if (!name || !brand || !categoryId || !productType) {
        res.status(400).json({ error: 'Name, brand, category, and product type are required.' });
        return;
      }

      const amazonUrl = validateMarketplaceUrl(body.amazonUrl, 'amazon.in');
      const flipkartUrl = validateMarketplaceUrl(body.flipkartUrl, 'flipkart.com');
      if (!amazonUrl && !flipkartUrl) {
        res.status(400).json({
          error: 'At least one verified Amazon India (amazon.in) or Flipkart (flipkart.com) HTTPS URL is required.',
        });
        return;
      }

      const verifiedPriceRaw =
        body.verifiedPriceInr === null || body.verifiedPriceInr === undefined || body.verifiedPriceInr === ''
          ? null
          : Number(body.verifiedPriceInr);
      if (verifiedPriceRaw !== null && (!Number.isFinite(verifiedPriceRaw) || verifiedPriceRaw < 0)) {
        res.status(400).json({ error: 'Verified price must be a non-negative number or blank.' });
        return;
      }

      const rawImages = Array.isArray(body.images)
        ? body.images.map(String).filter((u: string) => isValidImagePath(u))
        : [];

      const stages: PregnancyStageTag[] = Array.isArray(body.pregnancyStages)
        ? body.pregnancyStages.filter(
            (s: unknown): s is PregnancyStageTag =>
              s === 'early' || s === 'middle' || s === 'late' || s === 'postpartum',
          )
        : [];

      const product = await shopRepo.createProduct({
        categoryId,
        name,
        brand,
        productType,
        shortDescription: String(body.shortDescription || ''),
        description: String(body.description || body.shortDescription || ''),
        verifiedPriceInr: verifiedPriceRaw,
        priceNote: String(body.priceNote || (verifiedPriceRaw ? 'Approx. verified price' : 'View latest price')),
        amazonUrl,
        flipkartUrl,
        images: rawImages,
        specifications:
          body.specifications && typeof body.specifications === 'object' ? body.specifications : {},
        ingredientsOrMaterials: String(body.ingredientsOrMaterials || ''),
        intendedUse: String(body.intendedUse || ''),
        safetyWarnings: String(body.safetyWarnings || ''),
        medicalDisclaimerRequired: Boolean(body.medicalDisclaimerRequired),
        pregnancyStages: stages,
        popularityScore: Number(body.popularityScore || 80),
        isFeatured: Boolean(body.isFeatured),
        isPopular: Boolean(body.isPopular),
        isRecommended: Boolean(body.isRecommended),
        isActive: body.isActive === undefined ? true : Boolean(body.isActive),
      });

      res.status(201).json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create product' });
    }
  });

  router.put('/admin/products/:id', requireAuth, requireShopAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const patch: Record<string, unknown> = { ...body };

      if ('amazonUrl' in body) {
        patch.amazonUrl = validateMarketplaceUrl(body.amazonUrl, 'amazon.in');
      }
      if ('flipkartUrl' in body) {
        patch.flipkartUrl = validateMarketplaceUrl(body.flipkartUrl, 'flipkart.com');
      }
      if ('verifiedPriceInr' in body) {
        const val =
          body.verifiedPriceInr === null || body.verifiedPriceInr === undefined || body.verifiedPriceInr === ''
            ? null
            : Number(body.verifiedPriceInr);
        if (val !== null && (!Number.isFinite(val) || val < 0)) {
          res.status(400).json({ error: 'Verified price must be a non-negative number or blank.' });
          return;
        }
        patch.verifiedPriceInr = val;
      }
      if (Array.isArray(body.images)) {
        patch.images = body.images.map(String).filter((u: string) => isValidImagePath(u));
      }

      const product = await shopRepo.updateProduct(String(req.params.id), patch);
      res.json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update product' });
    }
  });

  router.delete('/admin/products/:id', requireAuth, requireShopAdmin, async (req: AuthRequest, res: Response) => {
    try {
      await shopRepo.deleteProduct(String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to delete product' });
    }
  });

  router.post('/admin/upload-image', requireAuth, requireShopAdmin, (req: AuthRequest, res: Response) => {
    try {
      const fileName = String(req.body?.fileName || 'product.jpg').replace(/[^a-zA-Z0-9._-]/g, '');
      const base64 = String(req.body?.base64 || '');
      if (!base64) {
        res.status(400).json({ error: 'Image data is required.' });
        return;
      }
      const cleaned = base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      const buf = Buffer.from(cleaned, 'base64');
      if (buf.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
        return;
      }
      const ext = (fileName.split('.').pop() || 'jpg').toLowerCase();
      if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
        res.status(400).json({ error: 'Only JPG, PNG, and WebP images are supported.' });
        return;
      }
      const storedName = `img-${Date.now()}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
      const outPath = shopRepo.getShopImageFilePath(storedName);
      fs.writeFileSync(outPath, buf);
      res.status(201).json({ url: `/api/shop/images/${storedName}` });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Image upload failed' });
    }
  });

  router.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Shop endpoint not found.' });
  });

  return router;
}
