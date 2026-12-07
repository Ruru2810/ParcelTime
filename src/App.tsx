import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { PublicNavbar } from './components/public/PublicNavbar.tsx';
import { PublicFooter } from './components/public/PublicFooter.tsx';
import { LandingPage } from './pages/public/LandingPage.tsx';
import {
  ContactPage,
  FeaturesPage,
  HowItWorksPage,
  SecurityPage,
  SocietiesPage,
} from './pages/public/PublicSubpages.tsx';
import { AuthPages } from './pages/public/AuthPages.tsx';
import { ResidentApp } from './pages/resident/ResidentApp.tsx';
import { AdminApp } from './pages/admin/AdminApp.tsx';
import { StaffApp } from './pages/staff/StaffApp.tsx';
import type { PublicRoute, UserRole } from './types/parceltime.ts';

function AppRouter() {
  const { user, loading, loginDemoRole } = useAuth();
  const [publicRoute, setPublicRoute] = useState<PublicRoute>('landing');
  const [viewingPublicSite, setViewingPublicSite] = useState(false);

  useEffect(() => {
    if (user) {
      setViewingPublicSite(false);
    }
  }, [user?.uid, user?.role]);

  const navigatePublic = (route: PublicRoute) => {
    setPublicRoute(route);
    setViewingPublicSite(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDemoLogin = async (role: UserRole) => {
    await loginDemoRole(role);
    setViewingPublicSite(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-lg font-semibold text-[#101828]">ParcelTime</p>
          <p className="text-xs text-[#344054]">Loading workspace...</p>
        </div>
      </div>
    );
  }

  // Protected Role-Based Application Routing
  if (user && !viewingPublicSite) {
    if (user.role === 'admin') {
      return <AdminApp onGoPublic={() => navigatePublic('landing')} />;
    }
    if (user.role === 'staff') {
      return <StaffApp onGoPublic={() => navigatePublic('landing')} />;
    }
    return <ResidentApp onGoPublic={() => navigatePublic('landing')} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <PublicNavbar
        activeRoute={publicRoute}
        onNavigate={navigatePublic}
        isAuthenticated={Boolean(user)}
        onOpenWorkspace={() => setViewingPublicSite(false)}
      />

      <main className="flex-1">
        {publicRoute === 'landing' && (
          <LandingPage onNavigate={navigatePublic} onDemoLogin={handleDemoLogin} />
        )}
        {publicRoute === 'how-it-works' && <HowItWorksPage onNavigate={navigatePublic} />}
        {publicRoute === 'features' && <FeaturesPage onNavigate={navigatePublic} />}
        {publicRoute === 'societies' && <SocietiesPage onNavigate={navigatePublic} />}
        {publicRoute === 'security' && <SecurityPage onNavigate={navigatePublic} />}
        {publicRoute === 'contact' && <ContactPage />}
        {(publicRoute === 'login' || publicRoute === 'register' || publicRoute === 'staff-login') && (
          <AuthPages
            mode={publicRoute}
            onNavigate={(r) => {
              navigatePublic(r);
            }}
          />
        )}
      </main>

      <PublicFooter onNavigate={navigatePublic} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
