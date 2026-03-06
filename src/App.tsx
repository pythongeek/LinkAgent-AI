import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { Spinner } from '@/components/ui/spinner';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';

// Pages
// ⚡ Bolt Performance Optimization:
// Replaced synchronous component imports with React.lazy() to enable code splitting.
// This significantly reduces the initial JavaScript bundle size, speeding up
// initial page load times by only loading page chunks when users navigate to them.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Personas = lazy(() => import('./pages/Personas'));
const PersonaCreate = lazy(() => import('./pages/PersonaCreate'));
const ContentStudio = lazy(() => import('./pages/ContentStudio'));
const ContentHistory = lazy(() => import('./pages/ContentHistory'));
const TrendExplorer = lazy(() => import('./pages/TrendExplorer'));
const CompetitorAnalysis = lazy(() => import('./pages/CompetitorAnalysis'));
const ProfileAudit = lazy(() => import('./pages/ProfileAudit'));
const Settings = lazy(() => import('./pages/Settings'));
const ImageGenerator = lazy(() => import('./pages/ImageGenerator'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Main App Routes */}
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <Dashboard />
                  </Suspense>
                } />
                <Route path="/personas" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <Personas />
                  </Suspense>
                } />
                <Route path="/personas/create" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <PersonaCreate />
                  </Suspense>
                } />
                <Route path="/personas/edit/:id" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <PersonaCreate />
                  </Suspense>
                } />
                <Route path="/content/studio" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <ContentStudio />
                  </Suspense>
                } />
                <Route path="/content/history" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <ContentHistory />
                  </Suspense>
                } />
                <Route path="/trends" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <TrendExplorer />
                  </Suspense>
                } />
                <Route path="/competitors" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <CompetitorAnalysis />
                  </Suspense>
                } />
                <Route path="/audit" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <ProfileAudit />
                  </Suspense>
                } />
                <Route path="/images" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <ImageGenerator />
                  </Suspense>
                } />
                <Route path="/settings" element={
                  <Suspense fallback={<div className="flex h-[50vh] w-full items-center justify-center"><Spinner className="w-8 h-8" /></div>}>
                    <Settings />
                  </Suspense>
                } />
              </Route>

              {/* Redirect */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
