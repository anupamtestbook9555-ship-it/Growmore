import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SiteCatalogProvider, useSiteCatalog } from './context/SiteCatalogContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { GrowMoreAssistant } from './components/GrowMoreAssistant';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { PageTransition } from './components/MotionPrimitives';
import { applyRouteSeo } from './utils/seo';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { WorkPage } from './pages/WorkPage';
import { ProcessPage } from './pages/ProcessPage';
import { InsightsPage } from './pages/InsightsPage';
import { CompanyPages } from './pages/CompanyPages';
import { ContactPage } from './pages/ContactPage';
import { StartProjectPage } from './pages/StartProjectPage';
import { AuthPages } from './pages/AuthPages';
import { AdminDashboard } from './pages/AdminDashboard';

function normalizePath(rawPath: string): string {
  const pathOnly = rawPath.split('?')[0].split('#')[0] || '/';
  if (pathOnly.length > 1 && pathOnly.endsWith('/')) {
    return pathOnly.slice(0, -1);
  }
  return pathOnly;
}

function AppRouter() {
  const { siteSettings, divisions } = useSiteCatalog();
  const { sessionUser, consumeRedirectNavigation } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let serviceMeta: { name: string; description: string } | undefined;
    if (currentPath.startsWith('/services/')) {
      const slug = currentPath.slice('/services/'.length);
      const found = divisions.find((d) => d.slug === slug);
      if (found) {
        serviceMeta = { name: found.name, description: found.shortDesc };
      }
    }
    applyRouteSeo(currentPath, siteSettings, serviceMeta);
  }, [currentPath, siteSettings, divisions]);

  const navigate = useCallback((nextRaw: string) => {
    const nextPath = normalizePath(nextRaw);
    if (nextPath !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', nextRaw);
    }
    setCurrentPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (sessionUser && consumeRedirectNavigation()) {
      navigate(sessionUser.destination);
    }
  }, [sessionUser, consumeRedirectNavigation, navigate]);

  if (currentPath === '/admin/dashboard') {
    return <AdminDashboard onNavigate={navigate} />;
  }

  const renderPublicPage = () => {
    if (currentPath === '/') {
      return <HomePage onNavigate={navigate} />;
    }
    if (currentPath === '/about') {
      return <CompanyPages page="about" onNavigate={navigate} />;
    }
    if (currentPath === '/process') {
      return <ProcessPage onNavigate={navigate} />;
    }
    if (currentPath === '/insights') {
      return <InsightsPage onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/insights/')) {
      const slug = currentPath.slice('/insights/'.length);
      return <InsightsPage slug={slug} onNavigate={navigate} />;
    }
    if (currentPath === '/services') {
      return <ServicesPage onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/services/')) {
      const slug = currentPath.slice('/services/'.length);
      return <ServicesPage slug={slug} onNavigate={navigate} />;
    }
    if (currentPath === '/work') {
      return <WorkPage onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/work/')) {
      const slug = currentPath.slice('/work/'.length);
      return <WorkPage slug={slug} onNavigate={navigate} />;
    }
    if (currentPath === '/pricing') {
      return <CompanyPages page="pricing" onNavigate={navigate} />;
    }
    if (currentPath === '/industries') {
      return <CompanyPages page="industries" onNavigate={navigate} />;
    }
    if (currentPath === '/faq') {
      return <CompanyPages page="faq" onNavigate={navigate} />;
    }
    if (currentPath === '/privacy') {
      return <CompanyPages page="privacy" onNavigate={navigate} />;
    }
    if (currentPath === '/terms') {
      return <CompanyPages page="terms" onNavigate={navigate} />;
    }
    if (currentPath === '/contact') {
      return <ContactPage />;
    }
    if (currentPath === '/start-project') {
      return <StartProjectPage onNavigate={navigate} />;
    }
    if (currentPath === '/login') {
      return <AuthPages mode="login" onNavigate={navigate} />;
    }
    if (currentPath === '/register') {
      return <AuthPages mode="register" onNavigate={navigate} />;
    }
    if (currentPath === '/forgot-password') {
      return <AuthPages mode="forgot-password" onNavigate={navigate} />;
    }

    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-4">
        <p className="font-mono text-xs text-[#777F89]">404 · Page Not Found</p>
        <h1 className="font-display text-3xl font-extrabold">We could not find that page.</h1>
        <p className="text-sm text-[#4B5563] dark:text-neutral-300">
          Explore GrowMore’s services, view concept case studies, or request a tailored project quotation.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-lg gm-btn-primary text-sm font-semibold"
          >
            Go Home
          </button>
          <button
            type="button"
            onClick={() => navigate('/start-project')}
            className="px-5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium gm-btn-secondary"
          >
            Get Quotation for Your Project
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-[#F8FAFC] overflow-x-hidden">
      <SiteHeader currentPath={currentPath} onNavigate={navigate} />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <PageTransition key={currentPath} routeKey={currentPath}>
            {renderPublicPage()}
          </PageTransition>
        </AnimatePresence>
      </main>
      <SiteFooter onNavigate={navigate} />
      <WhatsAppWidget />
      <GrowMoreAssistant onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <SiteCatalogProvider>
              <AppRouter />
            </SiteCatalogProvider>
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
