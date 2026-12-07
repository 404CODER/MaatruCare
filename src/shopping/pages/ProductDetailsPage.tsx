import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  ExternalLink,
  Heart,
  Info,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { ShopProduct } from '../../shared/types/shop';
import { shopApi } from '../api/shopApi';
import { ProductCard } from '../components/ProductCard';
import { useShop } from '../context/ShopContext';
import { ShopImage, formatInr } from '../utils/shopImages';

const STAGE_CHIP_TEXT: Record<string, string> = {
  early: 'Early Pregnancy',
  middle: 'Mid Pregnancy',
  late: 'Late Pregnancy',
  postpartum: 'Postpartum & Newborn',
};

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { savedProductIds, toggleWishlist, recordRecentlyViewed } = useShop();

  const [product, setProduct] = useState<ShopProduct | null>(null);
  const [related, setRelated] = useState<ShopProduct[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    shopApi
      .getProductDetail(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related);
        setSelectedImage(res.product.images[0] || null);
        setError(null);
        recordRecentlyViewed(res.product);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, recordRecentlyViewed]);

  if (loading) {
    return (
      <div className="space-y-6 pb-8">
        <div className="h-96 rounded-3xl bg-white border border-[var(--color-border-hairline)] animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-3xl bg-white border border-[var(--color-border-hairline)] p-8 text-center space-y-4">
        <p className="text-lg font-extrabold text-[var(--color-text-primary)]">
          {error || 'Product not found'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/patient/shopping')}
          className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-primary)] text-white text-sm font-bold"
        >
          Back to Discover
        </button>
      </div>
    );
  }

  const isSaved = savedProductIds.has(product.id);
  const specEntries = Object.entries(product.specifications || {});

  return (
    <div className="space-y-8 pb-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          to={`/patient/shopping/category/${product.categorySlug}`}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-text-brand)]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to {product.categoryName || 'Catalogue'}</span>
        </Link>
      </div>

      {/* Main Product Showcase */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-3">
          <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-[#FBF2F5] via-white to-[#EEF6FC] border border-[var(--color-border-hairline)] aspect-[4/3] shadow-[var(--shadow-card)]">
            <ShopImage
              src={selectedImage || product.images[0]}
              alt={product.name}
              fallbackTitle={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  className={`w-20 h-16 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${
                    selectedImage === imgUrl
                      ? 'border-[var(--color-brand-primary)]'
                      : 'border-[var(--color-border-hairline)] opacity-75 hover:opacity-100'
                  }`}
                >
                  <ShopImage
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & External Purchase Links */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl bg-white border border-[var(--color-border-hairline)] p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-[var(--color-text-brand)] uppercase tracking-wider">
                  {product.brand} · {product.productType}
                </span>
                <span className="text-[var(--color-text-secondary)]">
                  {product.categoryName || product.categorySlug}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-text-primary)] leading-tight">
                {product.name}
              </h1>

              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Stages */}
            {product.pregnancyStages.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                <Sparkles className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                <span className="font-bold text-[var(--color-text-primary)]">Relevant stages:</span>
                <span>
                  {product.pregnancyStages.map((s) => STAGE_CHIP_TEXT[s] || s).join(' · ')}
                </span>
              </div>
            )}

            {/* Verified Price + Marketplace Buttons */}
            <div className="rounded-2xl bg-[#FBF2F5]/75 border border-[var(--color-border-hairline)] p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  {product.verifiedPriceInr !== null ? (
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-2xl sm:text-3xl font-extrabold text-[var(--color-text-primary)]">
                        {formatInr(product.verifiedPriceInr)}
                      </span>
                      <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                        {product.priceNote}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      <span className="text-lg font-extrabold text-[var(--color-text-brand)]">
                        View latest price
                      </span>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        Check live seller pricing directly on the official product page below
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl border text-xs font-bold transition-colors ${
                    isSaved
                      ? 'bg-[#FBF2F5] border-[var(--color-brand-primary)] text-[var(--color-text-brand)]'
                      : 'bg-white border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]'
                  }`}
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Heart className="w-4 h-4" aria-hidden="true" />
                      <span>Save for Later</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {product.amazonUrl && (
                  <a
                    href={product.amazonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-2xl bg-[#FFF3DC] hover:bg-[#FFE6B8] border border-[#ECC170] text-[#5C3D00] text-sm font-extrabold transition-colors"
                  >
                    <span>Buy on Amazon India</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                )}

                {product.flipkartUrl && (
                  <a
                    href={product.flipkartUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-2xl bg-[#E8F3FC] hover:bg-[#D5E9FA] border border-[#A9D0F0] text-[#114574] text-sm font-extrabold transition-colors"
                  >
                    <span>Buy on Flipkart</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>

              <p className="text-[11px] text-[var(--color-text-muted)]">
                Links open verified product pages in a new browser tab directly on Amazon India or
                Flipkart. Only available marketplaces are displayed.
              </p>
            </div>

            {/* Safety & Medical Disclaimer */}
            {(product.medicalDisclaimerRequired || product.safetyWarnings) && (
              <div className="rounded-2xl bg-[#FFF8EC] border border-[#F5DFB8] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#6E4208]">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-[#B4690E]" aria-hidden="true" />
                  <span>
                    {product.medicalDisclaimerRequired
                      ? 'Medical Consultation & Safety Guidance'
                      : 'Safety & Usage Information'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#7A4B0C] leading-relaxed">
                  {product.safetyWarnings}
                </p>
              </div>
            )}

            {/* Important Product Details */}
            <div className="space-y-4 pt-2 border-t border-[var(--color-border-hairline)]">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--color-text-primary)]">
                <Info className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>Important Product Information</span>
              </div>

              {product.intendedUse && (
                <div className="space-y-1">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    Intended Use
                  </h3>
                  <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
                    {product.intendedUse}
                  </p>
                </div>
              )}

              {product.ingredientsOrMaterials && (
                <div className="space-y-1">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    Composition / Materials
                  </h3>
                  <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
                    {product.ingredientsOrMaterials}
                  </p>
                </div>
              )}

              {specEntries.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    Key Specifications
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {specEntries.map(([key, value]) => (
                      <div
                        key={key}
                        className="rounded-2xl bg-[#FBF2F5]/60 border border-[var(--color-border-hairline)] px-3.5 py-2.5"
                      >
                        <div className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                          {key}
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
                          {value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[var(--color-text-primary)]">
            More in {product.categoryName || 'This Category'}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
