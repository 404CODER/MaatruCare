import React from 'react';
import { Loader2 } from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { LoginScreen } from '@/auth/LoginScreen';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { AshaPortalApp } from '@/asha-portal/AshaPortalApp';
import { LanguageProvider } from '@/asha-portal/i18n/LanguageContext';
import { PregnancyPortalApp } from '@/pregnancy-portal/PregnancyPortalApp';
import { InstallGuideModal } from '@/pwa/components/InstallAppButton';
import { InstallPage } from '@/pwa/InstallPage';
import { QrPage } from '@/pwa/QrPage';
import { PwaProvider } from '@/pwa/PwaContext';
import { UnifiedStoreProvider } from '@/shared/store/UnifiedStoreContext';

const RootRedirect: React.FC = () => {
  const { session, authLoading } = useAuth();
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-canvas)] text-[var(--color-text-secondary)]">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--color-text-brand)]" aria-hidden="true" />
          <span>Loading MaatruCare...</span>
        </div>
      </div>
    );
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={session.role === 'asha' ? '/asha' : '/patient'} replace />;
};

export function App() {
  return (
    <UnifiedStoreProvider>
      <AuthProvider>
        <LanguageProvider>
          <PwaProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginScreen />} />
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
                <Route path="*" element={<RootRedirect />} />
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
