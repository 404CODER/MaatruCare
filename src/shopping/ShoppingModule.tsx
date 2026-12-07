import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ShopSubHeader } from './components/ShopSubHeader';
import { ShopProvider } from './context/ShopContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CategoryListingPage } from './pages/CategoryListingPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { ShoppingHomePage } from './pages/ShoppingHomePage';
import { WishlistPage } from './pages/WishlistPage';

export const ShoppingModule: React.FC = () => {
  return (
    <ShopProvider>
      <div className="space-y-6">
        <ShopSubHeader />
        <Routes>
          <Route index element={<ShoppingHomePage />} />
          <Route path="catalog" element={<CategoryListingPage />} />
          <Route path="category/:slug" element={<CategoryListingPage />} />
          <Route path="product/:slug" element={<ProductDetailsPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/patient/shopping" replace />} />
        </Routes>
      </div>
    </ShopProvider>
  );
};
