import React from 'react';
import { Bookmark, ExternalLink, Heart, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { ShopImage, formatInr } from '../utils/shopImages';

export const WishlistPage: React.FC = () => {
  const { wishlist, toggleWishlist } = useShop();

  if (wishlist.length === 0) {
    return (
      <div className="rounded-3xl bg-white border border-[var(--color-border-hairline)] p-10 text-center space-y-4 shadow-[var(--shadow-card)]">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FBF2F5] flex items-center justify-center text-[var(--color-text-brand)]">
          <Bookmark className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-extrabold text-[var(--color-text-primary)]">
          Your Saved Product Shortlist is Empty
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
          Tap the heart icon on any pregnancy care item, supplement, or baby essential to keep a
          shortlist for hospital bag prep or doctor discussions.
        </p>
        <Link
          to="/patient/shopping/catalog"
          className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-[var(--color-brand-primary)] text-white text-sm font-bold hover:bg-[var(--color-brand-primary-hover)]"
        >
          Browse Recommendations
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="rounded-3xl bg-gradient-to-r from-[#FBF2F5] via-white to-[#F4F0FA] border border-[var(--color-border-hairline)] p-6 shadow-[var(--shadow-card)] flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--color-text-primary)]">
            Saved Products ({wishlist.length})
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Your maternal &amp; newborn checklist with direct Amazon India and Flipkart links
          </p>
        </div>
        <Heart className="w-7 h-7 text-[var(--color-brand-primary)] fill-[var(--color-brand-primary)] shrink-0" aria-hidden="true" />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {wishlist.map((entry) => {
          const p = entry.product;
          if (!p) return null;
          return (
            <div
              key={entry.id}
              className="rounded-3xl bg-white border border-[var(--color-border-hairline)] shadow-[var(--shadow-card)] overflow-hidden flex flex-col"
            >
              <Link to={`/patient/shopping/product/${p.slug}`} className="aspect-[4/3] bg-[#FBF2F5]">
                <ShopImage
                  src={p.images[0]}
                  alt={p.name}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="p-5 flex-1 flex flex-col gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[var(--color-text-brand)]">
                    {p.brand} · {p.categoryName || p.productType}
                  </div>
                  <Link
                    to={`/patient/shopping/product/${p.slug}`}
                    className="block font-extrabold text-[var(--color-text-primary)] hover:text-[var(--color-text-brand)]"
                  >
                    {p.name}
                  </Link>
                  <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2">
                    {p.shortDescription}
                  </p>
                </div>

                <div className="mt-auto pt-3 border-t border-[var(--color-border-hairline)] space-y-3">
                  <div className="flex items-center justify-between">
                    {p.verifiedPriceInr !== null ? (
                      <span className="text-lg font-extrabold text-[var(--color-text-primary)]">
                        {formatInr(p.verifiedPriceInr)}
                      </span>
                    ) : (
                      <span className="text-sm font-bold text-[var(--color-text-brand)]">
                        View latest price
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => void toggleWishlist(p.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#9E2A45] hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    {p.amazonUrl && (
                      <a
                        href={p.amazonUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl bg-[#FFF4E0] border border-[#F2C97D] text-[#5C3D00] text-xs font-bold"
                      >
                        <span>Buy on Amazon</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                    {p.flipkartUrl && (
                      <a
                        href={p.flipkartUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl bg-[#EEF6FC] border border-[#B9D8F2] text-[#154A7A] text-xs font-bold"
                      >
                        <span>Buy on Flipkart</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
