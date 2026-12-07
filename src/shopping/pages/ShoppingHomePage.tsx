import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Baby,
  CheckCircle2,
  HeartHandshake,
  Pill,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { useUnifiedStore } from '../../shared/store/UnifiedStoreContext';
import type { PregnancyStageTag, ShopCategory, ShopProduct } from '../../shared/types/shop';
import { shopApi } from '../api/shopApi';
import { ProductCard } from '../components/ProductCard';
import { useShop } from '../context/ShopContext';
import { SHOP_HERO_IMAGE, ShopImage } from '../utils/shopImages';

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  'pregnancy-supplements-healthcare': Pill,
  'pregnancy-essentials': HeartHandshake,
  'baby-products': Baby,
  'mother-postpartum-care': Sparkles,
  'pregnancy-nutrition': Utensils,
};

const STAGE_LABELS: Record<PregnancyStageTag, { label: string; sub: string }> = {
  early: {
    label: 'Early Pregnancy (Weeks 1–13)',
    sub: 'Comfort wear, hydration, insulated bottles & home food storage essentials',
  },
  middle: {
    label: 'Mid Pregnancy (Weeks 14–27)',
    sub: 'Side-sleep wedges, belly support belts, soft footwear & healthy snacking',
  },
  late: {
    label: 'Late Pregnancy (Weeks 28–40)',
    sub: 'Hospital bags, nursing bras, newborn diapers, layette, swaddles & baby care prep',
  },
  postpartum: {
    label: 'Postpartum & Newborn Care',
    sub: 'Breast pumps, feeding pillows, maternity pads, baby bathing & grooming care',
  },
};

function deriveStageTagFromPatient(stage?: string, week?: number): PregnancyStageTag {
  if (stage === 'postpartum') return 'postpartum';
  if (stage === 'trimester_1') return 'early';
  if (stage === 'trimester_2') return 'middle';
  if (stage === 'trimester_3') return 'late';
  if (typeof week === 'number') {
    if (week <= 13) return 'early';
    if (week <= 27) return 'middle';
    return 'late';
  }
  return 'middle';
}

export const ShoppingHomePage: React.FC = () => {
  const { categories, recentlyViewed } = useShop();
  const { session } = useAuth();
  const { getPatientById } = useUnifiedStore();
  const navigate = useNavigate();

  const patient = session?.patientId ? getPatientById(session.patientId) : undefined;
  const profileStage = deriveStageTagFromPatient(patient?.pregnancyStage, patient?.pregnancyWeek);

  const [selectedStage, setSelectedStage] = useState<PregnancyStageTag>(profileStage);
  const [heroSearch, setHeroSearch] = useState('');
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCollectionTab, setActiveCollectionTab] = useState<'recommended' | 'popular' | 'featured'>(
    'recommended',
  );

  useEffect(() => {
    setSelectedStage(profileStage);
  }, [profileStage]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    shopApi
      .getProducts({ sort: 'popular' })
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product recommendations');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Journey recommendations strictly exclude supplements/medicines requiring doctor guidance
  const journeyProducts = useMemo(() => {
    return products
      .filter(
        (p) =>
          p.pregnancyStages.includes(selectedStage) &&
          !p.medicalDisclaimerRequired,
      )
      .slice(0, 6);
  }, [products, selectedStage]);

  const recommendedProducts = useMemo(
    () => products.filter((p) => p.isRecommended).slice(0, 6),
    [products],
  );
  const popularProducts = useMemo(
    () => products.filter((p) => p.isPopular).slice(0, 6),
    [products],
  );
  const featuredProducts = useMemo(
    () => products.filter((p) => p.isFeatured).slice(0, 6),
    [products],
  );

  const displayedTabProducts =
    activeCollectionTab === 'recommended'
      ? recommendedProducts
      : activeCollectionTab === 'popular'
        ? popularProducts
        : featuredProducts;

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(
      q ? `/patient/shopping/catalog?search=${encodeURIComponent(q)}` : '/patient/shopping/catalog',
    );
  };

  const themeBg = (cat: ShopCategory) => {
    switch (cat.accentTheme) {
      case 'blue':
        return 'bg-[#EEF6FC] border-[#D2E6F7]';
      case 'lavender':
        return 'bg-[#F4F0FA] border-[#E0D5F3]';
      case 'mint':
        return 'bg-[#EFF9F4] border-[#CCEAD9]';
      default:
        return 'bg-[#FBF2F5] border-[#F2D5DF]';
    }
  };

  return (
    <div className="space-y-8 pb-6">
      {/* 1. Hero Recommendation Banner */}
      <section className="rounded-[28px] overflow-hidden border border-[var(--color-border-hairline)] bg-gradient-to-br from-[#FBF2F5] via-white to-[#EEF6FC] shadow-[var(--shadow-card)]">
        <div className="grid lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-brand)]">
                Maathru Care · Pregnancy &amp; Newborn Discovery
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--color-text-primary)] leading-tight">
                Shop for You &amp; Your Little One
              </h1>
              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] max-w-2xl leading-relaxed">
                Discover carefully selected products for every stage of your motherhood journey.
                Compare genuine brands and purchase directly on Amazon India or Flipkart.
              </p>
            </div>

            <form
              onSubmit={handleHeroSearch}
              className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
            >
              <div className="flex-1 flex items-center gap-2.5 bg-white border border-[var(--color-border-hairline)] rounded-2xl px-4 py-2.5 shadow-xs focus-within:border-[var(--color-brand-primary)]">
                <Search className="w-4 h-4 text-[var(--color-text-secondary)] shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search maternity pillows, diapers, breast pumps, Omron..."
                  aria-label="Search curated maternal and baby products"
                  className="w-full bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-2xl bg-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary-hover)] text-white text-sm font-bold whitespace-nowrap transition-colors shadow-xs"
              >
                <span>Explore Catalogue</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-semibold text-[var(--color-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1E7E4E]" aria-hidden="true" />
                Verified Amazon &amp; Flipkart Product Links
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1E7E4E]" aria-hidden="true" />
                Clinical Safety Notes Included
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1E7E4E]" aria-hidden="true" />
                Stage-Aware Suggestions
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 h-56 sm:h-72 lg:h-full min-h-[260px] relative">
            <ShopImage
              src={SHOP_HERO_IMAGE}
              alt="Curated maternal and newborn care essentials"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2. Category Navigation Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[var(--color-text-primary)]">
              Browse by Category
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
              Five specialized maternal and newborn wellness departments
            </p>
          </div>
          <Link
            to="/patient/shopping/catalog"
            className="text-xs sm:text-sm font-bold text-[var(--color-text-brand)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>View all {products.length || ''} products</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat.slug] || Sparkles;
            return (
              <Link
                key={cat.id}
                to={`/patient/shopping/category/${cat.slug}`}
                className={`group rounded-3xl border p-4 flex flex-col gap-3 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)] ${themeBg(cat)}`}
              >
                <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-white/80">
                  <ShopImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                    <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                      {cat.productCount ?? 0} items
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--color-text-primary)] leading-snug">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2">
                    {cat.tagline}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Recommended for Your Journey (Stage-Aware Discovery — Essentials & Non-Rx Prep Only) */}
      <section className="rounded-3xl bg-gradient-to-br from-[#F4F0FA]/70 via-white to-[#FBF2F5]/80 border border-[var(--color-border-hairline)] p-5 sm:p-7 space-y-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-[var(--color-text-primary)]">
                Recommended for Your Journey
              </h2>
              {patient && (
                <span className="text-xs font-bold text-[var(--color-text-brand)] bg-[#FBF2F5] border border-[#F2D5DF] px-2.5 py-0.5 rounded-full">
                  {patient.pregnancyStage === 'postpartum'
                    ? 'Your Profile: Postpartum'
                    : `Your Profile: Week ${patient.pregnancyWeek}`}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
              {STAGE_LABELS[selectedStage].sub}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(Object.keys(STAGE_LABELS) as PregnancyStageTag[]).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedStage(tag)}
                className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedStage === tag
                    ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
                    : 'bg-white border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] hover:bg-[#FBF2F5]'
                }`}
              >
                {tag === 'early'
                  ? 'Early (W1–13)'
                  : tag === 'middle'
                    ? 'Mid (W14–27)'
                    : tag === 'late'
                      ? 'Late (W28–40)'
                      : 'Postpartum'}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#EEF6FC] border border-[#CBE1F2] px-4 py-2.5 flex items-start gap-2.5 text-xs text-[#194E77]">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#1E6BA8]" aria-hidden="true" />
          <span>
            Personalized suggestions highlight non-prescription comfort, hydration, and baby prep
            items for your selected stage. Supplements and medicines are never auto-recommended by
            week—please consult your obstetrician for supplement guidance.
          </span>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-3xl bg-white/80 border border-[var(--color-border-hairline)] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {journeyProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Curated Discovery Collections (Recommended / Popular / Featured) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[var(--color-text-primary)]">
              Curated Maternal &amp; Baby Picks
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
              Switch collections to explore recommended, popular, and featured Indian brands
            </p>
          </div>

          <div className="inline-flex bg-white border border-[var(--color-border-hairline)] rounded-2xl p-1 gap-1 self-start">
            {[
              { id: 'recommended' as const, label: 'Recommended', icon: Sparkles },
              { id: 'popular' as const, label: 'Popular', icon: TrendingUp },
              { id: 'featured' as const, label: 'Featured', icon: HeartHandshake },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeCollectionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCollectionTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[var(--color-accent-pink)] text-[var(--color-text-brand)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-[#FDF0F3] border border-[#F2C2CE] px-4 py-3 text-sm text-[#9E2A45]">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedTabProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="flex justify-center pt-2">
          <Link
            to="/patient/shopping/catalog"
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-2xl bg-white border border-[var(--color-border-hairline)] hover:border-[var(--color-brand-primary)] text-sm font-bold text-[var(--color-text-primary)] shadow-xs transition-all"
          >
            <span>Browse Full Filtered Catalogue</span>
            <ArrowRight className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 5. Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--color-text-primary)]">
            Recently Viewed Products
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentlyViewed.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
        </section>
      )}

      {/* 6. Maternal Medical Advisory Banner */}
      <section className="rounded-3xl bg-[#FFF8EC] border border-[#F5DFB8] p-5 sm:p-6 flex items-start gap-3.5">
        <ShieldAlert className="w-6 h-6 text-[#B4690E] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-[#6E4208]">
            Important Clinical Guidance on Supplements, Medicines &amp; Maternal Nutrition
          </h3>
          <p className="text-xs sm:text-sm text-[#7A4B0C] leading-relaxed">
            This platform helps expecting mothers discover and compare authentic products on
            trusted Indian marketplaces. Supplements, folic acid, iron, calcium tablets, Vitamin D,
            and fortified maternal nutrition drinks should never be started or dosed independently.
            Always consult your obstetrician or healthcare provider before purchasing or using any
            supplement or medicine during pregnancy or breastfeeding.
          </p>
        </div>
      </section>
    </div>
  );
};
