import React from 'react';
import { ExternalLink, Heart, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ShopProduct } from '../../shared/types/shop';
import { useShop } from '../context/ShopContext';
import { ShopImage, formatInr } from '../utils/shopImages';

interface ProductCardProps {
  product: ShopProduct;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, compact = false }) => {
  const { savedProductIds, toggleWishlist } = useShop();
  const isSaved = savedProductIds.has(product.id);

  return (
    <article className="group bg-white rounded-3xl border border-[var(--color-border-hairline)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] transition-all duration-300 flex flex-col overflow-hidden">
      <div className="relative bg-gradient-to-br from-[#FBF2F5] via-[#F4F0FA] to-[#EEF6FC] aspect-[4/3] overflow-hidden">
        <Link to={`/patient/shopping/product/${product.slug}`} className="block w-full h-full">
          <ShopImage
            src={product.images[0]}
            alt={product.name}
            fallbackTitle={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
        </Link>

        <button
          type="button"
          onClick={() => void toggleWishlist(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 backdrop-blur-xs shadow-xs flex items-center justify-center text-[var(--color-brand-primary)] hover:scale-105 transition-transform"
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-[var(--color-brand-primary)]' : ''}`} />
        </button>

        {product.isFeatured && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#643A78] text-[11px] font-bold shadow-xs">
            Featured
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)] font-semibold">
            <span className="truncate">{product.brand}</span>
            <span className="truncate text-[var(--color-text-brand)]">{product.categoryName || product.productType}</span>
          </div>

          <Link
            to={`/patient/shopping/product/${product.slug}`}
            className="block text-[15px] font-bold text-[var(--color-text-primary)] leading-snug line-clamp-2 hover:text-[var(--color-text-brand)] transition-colors"
          >
            {product.name}
          </Link>

          {!compact && (
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed line-clamp-2 pt-0.5">
              {product.shortDescription}
            </p>
          )}
        </div>

        {/* Important Product & Safety Note */}
        {(product.medicalDisclaimerRequired || product.safetyWarnings) && !compact && (
          <div className="rounded-2xl bg-[#FFF8EC] border border-[#F5DFB8] px-3 py-2 flex items-start gap-2 text-[11px] text-[#7A4B0C] leading-relaxed">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B4690E]" aria-hidden="true" />
            <span className="line-clamp-2">
              {product.medicalDisclaimerRequired
                ? 'Doctor guidance advised before use. '
                : ''}
              {product.safetyWarnings}
            </span>
          </div>
        )}

        {/* Price + Marketplace Purchase Links */}
        <div className="mt-auto pt-3 border-t border-[var(--color-border-hairline)] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              {product.verifiedPriceInr !== null ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-extrabold text-[var(--color-text-primary)]">
                    {formatInr(product.verifiedPriceInr)}
                  </span>
                  <span className="text-[11px] text-[var(--color-text-muted)]">Approx.</span>
                </div>
              ) : (
                <span className="text-sm font-bold text-[var(--color-text-brand)]">
                  View latest price
                </span>
              )}
            </div>

            <Link
              to={`/patient/shopping/product/${product.slug}`}
              className="text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-text-brand)] underline-offset-2 hover:underline whitespace-nowrap"
            >
              Details
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            {product.amazonUrl && (
              <a
                href={product.amazonUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-[#FFF4E0] hover:bg-[#FFE8BF] border border-[#F2C97D] text-[#5C3D00] text-xs font-bold transition-colors whitespace-nowrap"
              >
                <span>Buy on Amazon</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
            {product.flipkartUrl && (
              <a
                href={product.flipkartUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-[#EEF6FC] hover:bg-[#DCEDFB] border border-[#B9D8F2] text-[#154A7A] text-xs font-bold transition-colors whitespace-nowrap"
              >
                <span>Buy on Flipkart</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
