import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AssistantLauncher } from './components/AssistantLauncher';
import { GuidedTourProvider, useGuidedTour } from './components/GuidedTour';
import { AssistantPageContextProvider } from './context/AssistantPageContext';
import { CardSkeleton } from './components/LoadingSkeleton';

const RouteLoading: React.FC = () => (
  <div className="min-h-screen bg-background p-4 sm:p-7" role="status" aria-label="Loading page">
    <span className="sr-only">Loading RiskRadar page</span>
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => <CardSkeleton key={index} />)}
      </div>
    </div>
  </div>
);

const Login = lazy(() => import('./pages/Login').then((module) => ({ default: module.Login })));
const Register = lazy(() => import('./pages/Register').then((module) => ({ default: module.Register })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const Transactions = lazy(() => import('./pages/Transactions').then((module) => ({ default: module.Transactions })));
const TransactionDetail = lazy(() => import('./pages/TransactionDetail').then((module) => ({ default: module.TransactionDetail })));
const Drift = lazy(() => import('./pages/Drift').then((module) => ({ default: module.Drift })));
const Admin = lazy(() => import('./pages/Admin').then((module) => ({ default: module.Admin })));
const DesignPreview = lazy(() =>
  import('./pages/DesignPreview').then((module) => ({ default: module.DesignPreview }))
);

const AppLayoutContent: React.FC = () => {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('riskradar-sidebar-collapsed') === 'true');
  const [mobileOpen, setMobileOpen] = useState(false);
  const { startTour } = useGuidedTour();

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => !current);
  }, []);
  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    localStorage.setItem('riskradar-sidebar-collapsed', String(collapsed));
  }, [collapsed]);

  return (
    <div className="app-canvas min-h-screen flex flex-col md:flex-row text-text">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobile}
        onStartTour={startTour}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 min-w-0 p-4 sm:p-7 xl:p-9 max-w-[1720px] mx-auto w-full">
          <Outlet />
          <footer className="mt-10 border-t border-border pt-5 text-xs text-muted" aria-labelledby="about-riskradar">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="about-riskradar" className="font-semibold text-text">About RiskRadar</h2>
                <p className="mt-1">Spring Boot · FastAPI · XGBoost · React · TypeScript · PostgreSQL</p>
              </div>
              <a href="https://github.com/dhruvim-03/RiskRadar" target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 rounded text-primary underline underline-offset-2 hover:text-primary-hover">
                Project on GitHub <span aria-hidden="true">↗</span>
              </a>
            </div>
          </footer>
        </main>
      </div>
      <AssistantLauncher onStartTour={startTour} />
    </div>
  );
};

const AppLayout: React.FC = () => <GuidedTourProvider>
  <AssistantPageContextProvider>
    <AppLayoutContent />
  </AssistantPageContextProvider>
</GuidedTourProvider>;

export const App: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        {/* Public Auth Routes */}
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />}
        />

        {/* Protected App Routes */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/transactions/:id" element={<TransactionDetail />} />
          <Route path="/drift" element={<Drift />} />

          {/* Admin Only Route */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <Admin />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Dev-only Design System Preview */}
        {import.meta.env.DEV && (
          <Route path="/design-preview" element={<DesignPreview />} />
        )}

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
};

export default App;
