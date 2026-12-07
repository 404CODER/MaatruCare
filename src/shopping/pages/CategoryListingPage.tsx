import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Filter, RotateCcw, Search, ShieldAlert } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { CatalogSortOption, PregnancyStageTag, ShopProduct } from '../../shared/types/shop';
import { shopApi } from '../api/shopApi';
import { ProductCard } from '../components/ProductCard';
import { useShop } from '../context/ShopContext';

export const CategoryListingPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useShop();

  const activeCategorySlug = slug || searchParams.get('category') || 'all';
  const [searchText, setSearchText] = useState(searchParams.get('search') || '');
  const [selectedBrand, setSelectedBrand] = useState(searchParams.get('brand') || 'all');
  const [selectedType, setSelectedType] = useState(searchParams.get('productType') || 'all');
  const [selectedStage, setSelectedStage] = useState<PregnancyStageTag | 'all'>(
    (searchParams.get('stage') as PregnancyStageTag) || 'all',
  );
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [popularOnly, setPopularOnly] = useState(searchParams.get('popular') === 'true');
  const [sort, setSort] = useState<CatalogSortOption>(
    (searchParams.get('sort') as CatalogSortOption) || 'popular',
  );

  const [allCatalogProducts, setAllCatalogProducts] = useState<ShopProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearchText(q);
  }, [searchParams]);

  // Load distinct brand & productType options for the selected category
  useEffect(() => {
    shopApi
      .getProducts({ category: activeCategorySlug !== 'all' ? activeCategorySlug : undefined })
      .then((res) => setAllCatalogProducts(res.products))
      .catch(() => {});
  }, [activeCategorySlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    shopApi
      .getProducts({
        category: activeCategorySlug !== 'all' ? activeCategorySlug : undefined,
        search: searchText || undefined,
        brand: selectedBrand !== 'all' ? selectedBrand : undefined,
        productType: selectedType !== 'all' ? selectedType : undefined,
        minPrice: minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined,
        popularOnly,
        stage: selectedStage !== 'all' ? selectedStage : undefined,
        sort,
      })
      .then((res) => {
        if (!active) return;
        setFilteredProducts(res.products);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load products');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    activeCategorySlug,
    searchText,
    selectedBrand,
    selectedType,
    minPrice,
    maxPrice,
    popularOnly,
    selectedStage,
    sort,
  ]);

  const brands = useMemo(
    () => Array.from(new Set(allCatalogProducts.map((p) => p.brand))).sort(),
    [allCatalogProducts],
  );
  const productTypes = useMemo(
    () => Array.from(new Set(allCatalogProducts.map((p) => p.productType))).sort(),
    [allCatalogProducts],
  );

  const activeCategoryObj = categories.find((c) => c.slug === activeCategorySlug);
  const showMedicalNotice =
    activeCategorySlug === 'pregnancy-supplements-healthcare' ||
    activeCategorySlug === 'pregnancy-nutrition';

  const handleResetFilters = () => {
    setSearchText('');
    setSelectedBrand('all');
    setSelectedType('all');
    setSelectedStage('all');
    setMinPrice('');
    setMaxPrice('');
    setPopularOnly(false);
    setSort('popular');
    setSearchParams({});
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#FBF2F5] via-white to-[#EEF6FC] border border-[var(--color-border-hairline)] p-6 shadow-[var(--shadow-card)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-brand)]">
              {activeCategoryObj ? 'Department Catalogue' : 'Full Product Discovery'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-text-primary)]">
              {activeCategoryObj ? activeCategoryObj.name : 'All Recommended Maternal & Baby Products'}
            </h1>
          </div>
          <span className="text-xs font-bold text-[var(--color-text-secondary)] bg-white px-3.5 py-2 rounded-full border border-[var(--color-border-hairline)]">
            {filteredProducts.length} verified product{filteredProducts.length === 1 ? '' : 's'}
          </span>
        </div>
        <p className="text-sm text-[var(--color-text-secondary)] max-w-3xl">
          {activeCategoryObj
            ? activeCategoryObj.description
            : 'Filter by category, brand, product type, price range, or popularity and purchase directly via Amazon India or Flipkart.'}
        </p>
      </div>

      {/* Category Switcher Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Link
          to="/patient/shopping/catalog"
          onClick={() => {
            setSelectedBrand('all');
            setSelectedType('all');
          }}
          className={`px-4 py-2.5 min-h-[42px] rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
            activeCategorySlug === 'all'
              ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
              : 'bg-white border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] hover:bg-[#FBF2F5]'
          }`}
        >
          All Categories
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/patient/shopping/category/${cat.slug}`}
            onClick={() => {
              setSelectedBrand('all');
              setSelectedType('all');
            }}
            className={`px-4 py-2.5 min-h-[42px] rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
              activeCategorySlug === cat.slug
                ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
                : 'bg-white border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] hover:bg-[#FBF2F5]'
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {/* Clinical Consultation Notice */}
      {showMedicalNotice && (
        <div className="rounded-3xl bg-[#FFF8EC] border border-[#F5DFB8] p-4 sm:p-5 flex items-start gap-3 text-xs sm:text-sm text-[#7A4B0C]">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#B4690E]" aria-hidden="true" />
          <div>
            <strong className="font-extrabold block text-[#5E3805] mb-0.5">
              Consult Your Doctor Before Using Supplements, Medicines, or Nutrition Mixes
            </strong>
            <span>
              Do not start folic acid, iron, calcium, Vitamin D, or fortified maternal drinks
              without your obstetrician’s personalized advice and dosage confirmation based on your
              trimester and clinical test reports.
            </span>
          </div>
        </div>
      )}

      {/* Filter + Sort Toolbar */}
      <div className="rounded-3xl bg-white border border-[var(--color-border-hairline)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--color-text-primary)]">
            <Filter className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
            <span>Filter &amp; Sort Products</span>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-text-brand)] px-3 py-1.5 rounded-xl hover:bg-[#FBF2F5]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="flex items-center gap-2 rounded-2xl border border-[var(--color-border-hairline)] px-3 py-2 bg-[#FBF2F5]/40">
            <Search className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Keyword or brand..."
              aria-label="Filter by keyword"
              className="w-full bg-transparent text-xs font-medium focus:outline-none min-h-[28px]"
            />
          </div>

          {/* Brand */}
          <select
            aria-label="Filter by brand"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="rounded-2xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs font-semibold bg-white min-h-[42px] focus:outline-none focus:border-[var(--color-brand-primary)]"
          >
            <option value="all">All Brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          {/* Product Type */}
          <select
            aria-label="Filter by product type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="rounded-2xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs font-semibold bg-white min-h-[42px] focus:outline-none focus:border-[var(--color-brand-primary)]"
          >
            <option value="all">All Product Types</option>
            {productTypes.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>

          {/* Stage */}
          <select
            aria-label="Filter by pregnancy stage"
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value as PregnancyStageTag | 'all')}
            className="rounded-2xl border border-[var(--color-border-hairline)] px-3 py-2 text-xs font-semibold bg-white min-h-[42px] focus:outline-none focus:border-[var(--color-brand-primary)]"
          >
            <option value="all">All Journey Stages</option>
            <option value="early">Early Pregnancy (W1–13)</option>
            <option value="middle">Mid Pregnancy (W14–27)</option>
            <option value="late">Late Pregnancy (W28–40)</option>
            <option value="postpartum">Postpartum &amp; Newborn</option>
          </select>

          {/* Price Range */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min ₹"
              aria-label="Minimum verified price in INR"
              className="w-1/2 rounded-2xl border border-[var(--color-border-hairline)] px-2.5 py-2 text-xs font-semibold bg-white min-h-[42px] focus:outline-none focus:border-[var(--color-brand-primary)]"
            />
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max ₹"
              aria-label="Maximum verified price in INR"
              className="w-1/2 rounded-2xl border border-[var(--color-border-hairline)] px-2.5 py-2 text-xs font-semibold bg-white min-h-[42px] focus:outline-none focus:border-[var(--color-brand-primary)]"
            />
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2 rounded-2xl border border-[var(--color-border-hairline)] px-3 bg-white min-h-[42px]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value as CatalogSortOption)}
              className="w-full bg-transparent text-xs font-bold focus:outline-none"
            >
              <option value="popular">Popular Products</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Recently Added</option>
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={popularOnly}
            onChange={(e) => setPopularOnly(e.target.checked)}
            className="w-4 h-4 rounded accent-[var(--color-brand-primary)]"
          />
          <span>Show popular picks only</span>
        </label>
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="rounded-3xl bg-[#FDF0F3] border border-[#F2C2CE] p-6 text-sm text-[#9E2A45]">
          {error}
        </div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-96 rounded-3xl bg-white border border-[var(--color-border-hairline)] animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[var(--color-border-hairline)] p-10 text-center space-y-3">
          <p className="text-base font-extrabold text-[var(--color-text-primary)]">
            No products match these filters
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-md mx-auto">
            Try clearing price limits (items showing &ldquo;View latest price&rdquo; are hidden when a
            numeric price range is active) or reset all filters.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-primary)] text-white text-xs font-bold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
