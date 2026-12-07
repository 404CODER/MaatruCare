import React, { useState } from 'react';
import { BookmarkCheck, Home, LayoutGrid, Search, Settings2 } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';

export const ShopSubHeader: React.FC = () => {
  const { wishlist } = useShop();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/patient/shopping/catalog?search=${encodeURIComponent(q)}` : '/patient/shopping/catalog');
  };

  const navItems = [
    {
      label: 'Discover',
      to: '/patient/shopping',
      icon: Home,
      active: location.pathname === '/patient/shopping' || location.pathname === '/patient/shopping/',
    },
    {
      label: 'All Products',
      to: '/patient/shopping/catalog',
      icon: LayoutGrid,
      active:
        location.pathname.startsWith('/patient/shopping/catalog') ||
        location.pathname.startsWith('/patient/shopping/category'),
    },
    {
      label: 'Saved',
      to: '/patient/shopping/wishlist',
      icon: BookmarkCheck,
      active: location.pathname.startsWith('/patient/shopping/wishlist'),
      badge: wishlist.length > 0 ? wishlist.length : undefined,
    },
    {
      label: 'Manage Catalogue',
      to: '/patient/shopping/admin',
      icon: Settings2,
      active: location.pathname.startsWith('/patient/shopping/admin'),
    },
  ];

  return (
    <div className="rounded-3xl bg-white/95 border border-[var(--color-border-hairline)] shadow-[var(--shadow-card)] px-4 sm:px-6 py-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                  item.active
                    ? 'bg-[var(--color-accent-pink)] text-[var(--color-text-brand)] shadow-xs'
                    : 'text-[var(--color-text-secondary)] hover:bg-[#FBF2F5] hover:text-[var(--color-text-brand)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-brand-primary)] text-white leading-none">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 max-w-md flex items-center gap-2 bg-[#FBF2F5]/75 border border-[var(--color-border-hairline)] rounded-full pl-4 pr-1.5 py-1 focus-within:border-[var(--color-brand-primary)] focus-within:bg-white transition-colors"
        >
          <Search className="w-4 h-4 text-[var(--color-text-secondary)] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pillows, diapers, monitors, brands..."
            aria-label="Search pregnancy and baby products"
            className="w-full bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none min-h-[36px]"
          />
          <button
            type="submit"
            className="px-4 py-2 min-h-[36px] rounded-full bg-[var(--color-brand-primary)] text-white text-xs font-bold whitespace-nowrap shrink-0 hover:bg-[var(--color-brand-primary-hover)] transition-colors"
          >
            Search
          </button>
        </form>
      </div>
    </div>
  );
};
