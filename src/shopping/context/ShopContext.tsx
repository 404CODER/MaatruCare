import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import type { ShopCategory, ShopProduct, ShopWishlistItem } from '../../shared/types/shop';
import { shopApi } from '../api/shopApi';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface ShopContextValue {
  categories: ShopCategory[];
  wishlist: ShopWishlistItem[];
  savedProductIds: Set<string>;
  recentlyViewed: ShopProduct[];
  loading: boolean;
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  refreshShop: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  recordRecentlyViewed: (product: ShopProduct) => void;
}

const ShopContext = createContext<ShopContextValue | undefined>(undefined);

const RECENT_KEY = 'mhc_shop_recent_v2';

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useAuth();
  const isAuthenticated = Boolean(session);
  const [categories, setCategories] = useState<ShopCategory[]>([]);
  const [wishlist, setWishlist] = useState<ShopWishlistItem[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<ShopProduct[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_KEY);
      return saved ? (JSON.parse(saved) as ShopProduct[]) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      setTimeout(() => dismissToast(id), 3500);
    },
    [dismissToast],
  );

  const refreshShop = useCallback(async () => {
    try {
      const catRes = await shopApi.getCategories();
      setCategories(catRes.categories);
      if (isAuthenticated) {
        const wishRes = await shopApi.getWishlist();
        setWishlist(wishRes.wishlist);
      } else {
        setWishlist([]);
      }
    } catch (err) {
      console.warn('Recommendation catalog refresh failed:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshShop();
  }, [refreshShop]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      try {
        const res = await shopApi.toggleWishlist(productId);
        setWishlist(res.wishlist);
        showToast(res.saved ? 'Saved to your maternal favourites' : 'Removed from saved list', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not update saved items', 'error');
      }
    },
    [showToast],
  );

  const recordRecentlyViewed = useCallback((product: ShopProduct) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      const next = [product, ...filtered].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  }, []);

  const savedProductIds = new Set(wishlist.map((w) => w.productId));

  return (
    <ShopContext.Provider
      value={{
        categories,
        wishlist,
        savedProductIds,
        recentlyViewed,
        loading,
        toasts,
        showToast,
        dismissToast,
        refreshShop,
        toggleWishlist,
        recordRecentlyViewed,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm font-medium shadow-[var(--shadow-card)] border flex items-center justify-between gap-3 ${
                t.tone === 'error'
                  ? 'bg-[#FDF0F3] text-[#9E2A45] border-[#F2C2CE]'
                  : t.tone === 'info'
                    ? 'bg-[#EEF6FC] text-[#1D5A82] border-[#CBE1F2]'
                    : 'bg-[#F0FAF4] text-[#1C6B42] border-[#BBE5CB]'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-xs opacity-70 hover:opacity-100 px-1"
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </ShopContext.Provider>
  );
};

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
