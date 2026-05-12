import { Routes, Route, Navigate } from 'react-router'
import { useAuth } from '@/hooks/useAuth'
import { Suspense, lazy } from 'react'
import { Sidebar } from '@/components/Sidebar'
import { Toaster } from '@/components/ui/sonner'

const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const ContentStudio = lazy(() => import('./pages/ContentStudio'))
const TopicResearch = lazy(() => import('./pages/TopicResearch'))
const ContentCalendar = lazy(() => import('./pages/ContentCalendar'))
const Engagement = lazy(() => import('./pages/Engagement'))
const ProfileOptimizer = lazy(() => import('./pages/ProfileOptimizer'))
const Settings = lazy(() => import('./pages/Settings'))
const NotFound = lazy(() => import('./pages/NotFound'))

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-[#F3F4F6] dark:bg-[#0F172A]">
      <Sidebar />
      <main className="flex-1 overflow-y-auto ml-0 md:ml-64">
        <div className="p-6 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
      <Toaster />
    </div>
  )
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth({ redirectOnUnauthenticated: true })
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#F3F4F6]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0077B5]" />
      </div>
    )
  }
  return isAuthenticated ? <AppLayout>{children}</AppLayout> : <Navigate to="/login" />
}

export default function App() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-[#F3F4F6]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0077B5]" />
      </div>
    }>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/studio" element={<ProtectedRoute><ContentStudio /></ProtectedRoute>} />
        <Route path="/topics" element={<ProtectedRoute><TopicResearch /></ProtectedRoute>} />
        <Route path="/calendar" element={<ProtectedRoute><ContentCalendar /></ProtectedRoute>} />
        <Route path="/engagement" element={<ProtectedRoute><Engagement /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfileOptimizer /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
