import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Database,
  Edit3,
  ExternalLink,
  FolderPlus,
  ImagePlus,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  PregnancyStageTag,
  ShopAdminStatus,
  ShopCatalogStatus,
  ShopProduct,
} from '../../shared/types/shop';
import { shopApi } from '../api/shopApi';
import { useShop } from '../context/ShopContext';
import { BUNDLED_SHOP_IMAGE_PATHS, ShopImage, formatInr } from '../utils/shopImages';

interface ProductFormState {
  id?: string;
  categoryId: string;
  name: string;
  brand: string;
  productType: string;
  shortDescription: string;
  description: string;
  verifiedPriceInr: string;
  priceNote: string;
  amazonUrl: string;
  flipkartUrl: string;
  imageUrl: string;
  ingredientsOrMaterials: string;
  intendedUse: string;
  safetyWarnings: string;
  medicalDisclaimerRequired: boolean;
  pregnancyStages: PregnancyStageTag[];
  popularityScore: number;
  isFeatured: boolean;
  isPopular: boolean;
  isRecommended: boolean;
}

const EMPTY_FORM: ProductFormState = {
  categoryId: 'cat-pregnancy-essentials',
  name: '',
  brand: '',
  productType: '',
  shortDescription: '',
  description: '',
  verifiedPriceInr: '',
  priceNote: 'View latest price',
  amazonUrl: '',
  flipkartUrl: '',
  imageUrl: BUNDLED_SHOP_IMAGE_PATHS[0] || '',
  ingredientsOrMaterials: '',
  intendedUse: '',
  safetyWarnings: '',
  medicalDisclaimerRequired: false,
  pregnancyStages: ['middle'],
  popularityScore: 85,
  isFeatured: false,
  isPopular: true,
  isRecommended: true,
};

export const AdminDashboardPage: React.FC = () => {
  const { categories, refreshShop, showToast } = useShop();
  const [adminStatus, setAdminStatus] = useState<ShopAdminStatus | null>(null);
  const [dbStatus, setDbStatus] = useState<ShopCatalogStatus | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'products' | 'categories'>('products');

  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [catName, setCatName] = useState('');
  const [catTagline, setCatTagline] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const loadAdmin = useCallback(async () => {
    try {
      const [status, integ] = await Promise.all([
        shopApi.getAdminStatus(),
        shopApi.getCatalogStatus(),
      ]);
      setAdminStatus(status);
      setDbStatus(integ.database);
      if (status.isAdmin) {
        const res = await shopApi.adminGetProducts();
        setProducts(res.products);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to check catalogue admin access', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  const handleRefreshAccess = async () => {
    setCheckingAccess(true);
    try {
      await loadAdmin();
    } finally {
      setCheckingAccess(false);
    }
  };

  const handleCopyUid = async () => {
    if (!adminStatus?.currentUserUid) return;
    try {
      await navigator.clipboard.writeText(adminStatus.currentUserUid);
      showToast('Account ID copied to clipboard.', 'success');
    } catch {
      showToast('Unable to copy Account ID automatically.', 'error');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = String(reader.result || '');
          const res = await shopApi.adminUploadImage(file.name, base64);
          setForm((prev) => ({ ...prev, imageUrl: res.url }));
          showToast('Product image uploaded', 'success');
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
        } finally {
          setUploadingImage(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingImage(false);
    }
  };

  const toggleStage = (stage: PregnancyStageTag) => {
    setForm((prev) => ({
      ...prev,
      pregnancyStages: prev.pregnancyStages.includes(stage)
        ? prev.pregnancyStages.filter((s) => s !== stage)
        : [...prev.pregnancyStages, stage],
    }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedPrice =
        form.verifiedPriceInr.trim() === '' ? null : Number(form.verifiedPriceInr.trim());

      const payload = {
        categoryId: form.categoryId,
        name: form.name,
        brand: form.brand,
        productType: form.productType,
        shortDescription: form.shortDescription,
        description: form.description || form.shortDescription,
        verifiedPriceInr: parsedPrice,
        priceNote:
          form.priceNote.trim() ||
          (parsedPrice !== null ? 'Approx. verified price' : 'View latest price'),
        amazonUrl: form.amazonUrl.trim() || null,
        flipkartUrl: form.flipkartUrl.trim() || null,
        images: form.imageUrl ? [form.imageUrl] : [],
        specifications: { Brand: form.brand, Type: form.productType },
        ingredientsOrMaterials: form.ingredientsOrMaterials,
        intendedUse: form.intendedUse,
        safetyWarnings: form.safetyWarnings,
        medicalDisclaimerRequired: form.medicalDisclaimerRequired,
        pregnancyStages: form.pregnancyStages,
        popularityScore: Number(form.popularityScore || 80),
        isFeatured: form.isFeatured,
        isPopular: form.isPopular,
        isRecommended: form.isRecommended,
      };

      if (editing && form.id) {
        await shopApi.adminUpdateProduct(form.id, payload);
        showToast('Product recommendation updated', 'success');
      } else {
        await shopApi.adminCreateProduct(payload);
        showToast('New product added to catalogue', 'success');
      }

      setForm(EMPTY_FORM);
      setEditing(false);
      await Promise.all([loadAdmin(), refreshShop()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEditProduct = (p: ShopProduct) => {
    setEditing(true);
    setForm({
      id: p.id,
      categoryId: p.categoryId,
      name: p.name,
      brand: p.brand,
      productType: p.productType,
      shortDescription: p.shortDescription,
      description: p.description,
      verifiedPriceInr: p.verifiedPriceInr !== null ? String(p.verifiedPriceInr) : '',
      priceNote: p.priceNote,
      amazonUrl: p.amazonUrl || '',
      flipkartUrl: p.flipkartUrl || '',
      imageUrl: p.images[0] || BUNDLED_SHOP_IMAGE_PATHS[0],
      ingredientsOrMaterials: p.ingredientsOrMaterials,
      intendedUse: p.intendedUse,
      safetyWarnings: p.safetyWarnings,
      medicalDisclaimerRequired: p.medicalDisclaimerRequired,
      pregnancyStages: p.pregnancyStages,
      popularityScore: p.popularityScore,
      isFeatured: p.isFeatured,
      isPopular: p.isPopular,
      isRecommended: p.isRecommended,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProduct = async (p: ShopProduct) => {
    try {
      await shopApi.adminDeleteProduct(p.id);
      showToast(`Removed ${p.name}`, 'info');
      await Promise.all([loadAdmin(), refreshShop()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete product', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await shopApi.adminSaveCategory({
        name: catName,
        tagline: catTagline,
        description: catDesc,
      });
      setCatName('');
      setCatTagline('');
      setCatDesc('');
      showToast('Category saved', 'success');
      await refreshShop();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save category', 'error');
    }
  };

  if (!adminStatus?.isAdmin) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white border border-[var(--color-border-hairline)] p-8 shadow-[var(--shadow-card)] space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#FBF2F5] flex items-center justify-center text-[var(--color-text-brand)]">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-[var(--color-text-primary)]">
            Catalogue Manager Access Restricted
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Adding or editing MaatruCare catalogue products and uploading shop images is limited to
            accounts explicitly allowlisted in{' '}
            <span className="font-mono text-xs bg-[#FAF7F5] px-1.5 py-0.5 rounded border border-[var(--color-border-hairline)]">
              public.shop_admins
            </span>{' '}
            inside Supabase. Self-claiming and passcodes are disabled.
          </p>
        </div>

        {adminStatus && adminStatus.tableReady === false && (
          <div className="rounded-2xl bg-[#FFF6EB] border border-[#F2D3AA] p-3.5 text-xs text-[#6B4411]">
            The <span className="font-mono font-semibold">public.shop_admins</span> table has not
            been created yet. Run{' '}
            <span className="font-mono font-semibold">supabase/storage_and_shop_admin_rls.sql</span>{' '}
            in your Supabase SQL Editor first.
          </div>
        )}

        {adminStatus?.currentUserUid ? (
          <div className="rounded-2xl bg-[#FAF7F5] border border-[var(--color-border-hairline)] p-4 space-y-2">
            <p className="text-xs font-bold text-[var(--color-text-secondary)]">
              Your signed-in Supabase Account ID
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono text-[var(--color-text-primary)] break-all">
                {adminStatus.currentUserUid}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyUid()}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[var(--color-border-hairline)] text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[#F4F0FA] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy
              </button>
            </div>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              If you are the site owner, add this UUID to{' '}
              <span className="font-mono">public.shop_admins</span> in Supabase Dashboard, then click
              below.
            </p>
          </div>
        ) : (
          <p className="text-xs text-[var(--color-text-muted)]">
            Sign in with an allowlisted MaatruCare administrator account to manage the catalogue.
          </p>
        )}

        <button
          type="button"
          onClick={() => void handleRefreshAccess()}
          disabled={checkingAccess}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary-hover)] disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
        >
          <RefreshCw
            className={`w-4 h-4 ${checkingAccess ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {checkingAccess ? 'Checking access…' : 'Re-check Admin Access'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#FBF2F5] via-white to-[#EEF6FC] border border-[var(--color-border-hairline)] p-6 shadow-[var(--shadow-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--color-text-primary)]">
            Product Recommendation Catalogue Manager
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage verified product names, safety advisories, INR estimates, and direct Amazon/Flipkart links.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold ${
              activeTab === 'products'
                ? 'bg-[var(--color-brand-primary)] text-white'
                : 'bg-white border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)]'
            }`}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold ${
              activeTab === 'categories'
                ? 'bg-[var(--color-brand-primary)] text-white'
                : 'bg-white border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)]'
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>
      </div>

      {/* Supabase Sync Status */}
      {dbStatus && (
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center gap-3 text-xs ${
            dbStatus.supabaseTablesReady
              ? 'bg-[#F0FAF4] border-[#BBE5CB] text-[#1C6B42]'
              : 'bg-[#FFF8EC] border-[#F5DFB8] text-[#7A4B0C]'
          }`}
        >
          {dbStatus.supabaseTablesReady ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {dbStatus.supabaseTablesReady
              ? 'Connected to Supabase product catalog tables (shop_categories, shop_products, shop_wishlist_items).'
              : `Using local persistent catalog JSON fallback. Run supabase/schema.sql to enable live Supabase tables (${dbStatus.missingTables.join(', ')}).`}
          </span>
        </div>
      )}

      {activeTab === 'products' ? (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Add / Edit Product Form */}
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 rounded-3xl bg-white border border-[var(--color-border-hairline)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[var(--color-text-primary)]">
                {editing ? 'Edit Product Recommendation' : 'Add Product Recommendation'}
              </h2>
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setForm(EMPTY_FORM);
                  }}
                  className="text-xs font-bold text-[var(--color-text-brand)] hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Category *</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs font-semibold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Product Type *</label>
                <input
                  required
                  value={form.productType}
                  onChange={(e) => setForm({ ...form, productType: e.target.value })}
                  placeholder="e.g. Digital Thermometer"
                  className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Product Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Exact product name"
                  className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Brand *</label>
                <input
                  required
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="e.g. Omron, Pampers"
                  className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Verified Price ₹ (optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.verifiedPriceInr}
                  onChange={(e) => setForm({ ...form, verifiedPriceInr: e.target.value })}
                  placeholder="Leave blank -> View latest price"
                  className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Price Label</label>
                <input
                  value={form.priceNote}
                  onChange={(e) => setForm({ ...form, priceNote: e.target.value })}
                  placeholder="View latest price"
                  className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold">Amazon India HTTPS Product URL</label>
              <input
                type="url"
                value={form.amazonUrl}
                onChange={(e) => setForm({ ...form, amazonUrl: e.target.value })}
                placeholder="https://www.amazon.in/dp/..."
                className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold">Flipkart HTTPS Product URL</label>
              <input
                type="url"
                value={form.flipkartUrl}
                onChange={(e) => setForm({ ...form, flipkartUrl: e.target.value })}
                placeholder="https://www.flipkart.com/.../p/..."
                className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Short Description</label>
              <input
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                placeholder="Concise summary shown on product card"
                className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Intended Use</label>
              <input
                value={form.intendedUse}
                onChange={(e) => setForm({ ...form, intendedUse: e.target.value })}
                placeholder="Who/what this product supports"
                className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Safety Note / Advisory</label>
              <textarea
                rows={2}
                value={form.safetyWarnings}
                onChange={(e) => setForm({ ...form, safetyWarnings: e.target.value })}
                placeholder="Doctor consultation advice or usage precaution"
                className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
              />
            </div>

            {/* Image selector + upload */}
            <div className="space-y-2">
              <label className="block text-xs font-bold">Product Image</label>
              <div className="flex gap-2">
                <select
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="flex-1 rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
                >
                  {BUNDLED_SHOP_IMAGE_PATHS.map((p) => (
                    <option key={p} value={p}>
                      {p.split('/').pop()}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F4F0FA] text-[#5B3573] text-xs font-bold cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingImage ? '...' : 'Upload'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Stages */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">Journey Stages</label>
              <div className="flex flex-wrap gap-2">
                {(['early', 'middle', 'late', 'postpartum'] as PregnancyStageTag[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleStage(st)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      form.pregnancyStages.includes(st)
                        ? 'bg-[#FBF2F5] border-[var(--color-brand-primary)] text-[var(--color-text-brand)]'
                        : 'bg-white border-[var(--color-border-hairline)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-4 text-xs font-semibold">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.medicalDisclaimerRequired}
                  onChange={(e) =>
                    setForm({ ...form, medicalDisclaimerRequired: e.target.checked })
                  }
                />
                Doctor Disclaimer
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.isRecommended}
                  onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })}
                />
                Recommended
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.isPopular}
                  onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
                />
                Popular
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                Featured
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-2xl bg-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary-hover)] text-white text-sm font-bold disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : editing ? 'Update Product' : 'Add to Catalogue'}</span>
            </button>
          </form>

          {/* Product Catalogue Table */}
          <div className="lg:col-span-7 space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-[var(--color-border-hairline)] p-4 flex items-center gap-4 shadow-xs"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#FBF2F5]">
                  <ShopImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold text-[var(--color-text-brand)] truncate">
                    {p.brand} · {p.categoryName || p.categorySlug}
                  </div>
                  <div className="text-sm font-extrabold text-[var(--color-text-primary)] truncate">
                    {p.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-secondary)] mt-1">
                    <span className="font-bold">
                      {p.verifiedPriceInr !== null ? formatInr(p.verifiedPriceInr) : 'View latest price'}
                    </span>
                    {p.amazonUrl && (
                      <a
                        href={p.amazonUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#7A5200] hover:underline"
                      >
                        Amazon <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    {p.flipkartUrl && (
                      <a
                        href={p.flipkartUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#154A7A] hover:underline"
                      >
                        Flipkart <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditProduct(p)}
                    aria-label={`Edit ${p.name}`}
                    className="p-2 rounded-xl bg-[#EEF6FC] text-[#154A7A] hover:bg-[#DCEDFB]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteProduct(p)}
                    aria-label={`Delete ${p.name}`}
                    className="p-2 rounded-xl bg-[#FDF0F3] text-[#9E2A45] hover:bg-[#FADBE3]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveCategory}
            className="rounded-3xl bg-white border border-[var(--color-border-hairline)] p-6 space-y-4 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2 text-base font-extrabold">
              <FolderPlus className="w-5 h-5 text-[var(--color-text-brand)]" aria-hidden="true" />
              <span>Add / Update Category</span>
            </div>
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name"
              className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-sm"
            />
            <input
              value={catTagline}
              onChange={(e) => setCatTagline(e.target.value)}
              placeholder="Short Tagline"
              className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Department Description"
              className="w-full rounded-xl border border-[var(--color-border-hairline)] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-primary)] text-white text-sm font-bold"
            >
              Save Category
            </button>
          </form>

          <div className="space-y-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl bg-white border border-[var(--color-border-hairline)] p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-extrabold text-sm text-[var(--color-text-primary)]">
                    {c.name}
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">{c.tagline}</p>
                </div>
                <span className="text-xs font-bold text-[var(--color-text-brand)] shrink-0">
                  {c.productCount ?? 0} products
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
