import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthCallbackPage } from '@/auth/AuthCallbackPage';
import { AuthProvider } from '@/auth/AuthContext';
import { LoginScreen } from '@/auth/LoginScreen';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { AshaPortalApp } from '@/asha-portal/AshaPortalApp';
import { LanguageProvider } from '@/asha-portal/i18n/LanguageContext';
import { LandingPage } from '@/pages/LandingPage';
import { PregnancyPortalApp } from '@/pregnancy-portal/PregnancyPortalApp';
import { InstallGuideModal } from '@/pwa/components/InstallAppButton';
import { InstallPage } from '@/pwa/InstallPage';
import { QrPage } from '@/pwa/QrPage';
import { PwaProvider } from '@/pwa/PwaContext';
import { UnifiedStoreProvider } from '@/shared/store/UnifiedStoreContext';

/**
 * Renders the public MaatruCare homepage at "/".
 * If Supabase ever falls back to Site URL "/" with OAuth callback parameters (?code=, ?error=, #access_token=),
 * transparently forward to /auth/callback preserving query and hash so no OAuth return is dropped.
 */
const HomeRoute: React.FC = () => {
  const location = useLocation();
  const search = new URLSearchParams(location.search);
  const rawHash = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash;
  const hash = new URLSearchParams(rawHash);
  const hasOAuthReturn = Boolean(
    search.get('code') ||
      search.get('error') ||
      hash.get('access_token') ||
      hash.get('error'),
  );

  if (hasOAuthReturn) {
    return (
      <Navigate
        to={`/auth/callback${location.search}${location.hash}`}
        replace
      />
    );
  }

  return <LandingPage />;
};

export function App() {
  return (
    <UnifiedStoreProvider>
      <AuthProvider>
        <LanguageProvider>
          <PwaProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<HomeRoute />} />
                <Route path="/login" element={<LoginScreen initialMode="signin" />} />
                <Route path="/signup" element={<LoginScreen initialMode="signup" />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
                <Route path="/auth/callback/" element={<AuthCallbackPage />} />
                <Route path="/qr" element={<QrPage />} />
                <Route path="/install" element={<InstallPage />} />
                <Route
                  path="/patient/*"
                  element={
                    <ProtectedRoute allowedRole="patient">
                      <PregnancyPortalApp />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/asha/*"
                  element={
                    <ProtectedRoute allowedRole="asha">
                      <AshaPortalApp />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <InstallGuideModal />
            </BrowserRouter>
          </PwaProvider>
        </LanguageProvider>
      </AuthProvider>
    </UnifiedStoreProvider>
  );
}

export default App;
