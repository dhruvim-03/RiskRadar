import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AssistantLauncher } from './components/AssistantLauncher';
import { GuidedTourProvider, useGuidedTour } from './components/GuidedTour';
import { AssistantPageContextProvider } from './context/AssistantPageContext';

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
    <Suspense fallback={<div className="min-h-screen grid place-items-center text-sm text-muted" role="status">Loading RiskRadar…</div>}>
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
