import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider } from '@/hooks/useAuth'
import { ToastProvider } from '@/components/ui/Toast'
import { ProtectedRoute } from '@/components/admin/ProtectedRoute'
import { SetupBanner } from '@/components/SetupBanner'
import Home from '@/pages/Home'

// The dashboard loads only when someone opens /admin, so patients download less.
const AdminLogin = lazy(() => import('@/pages/AdminLogin'))
const AdminLayout = lazy(() => import('@/components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const Overview = lazy(() => import('@/pages/admin/Overview'))
const Appointments = lazy(() => import('@/pages/admin/Appointments'))
const Services = lazy(() => import('@/pages/admin/Services'))
const BusinessHours = lazy(() => import('@/pages/admin/BusinessHours'))
const BlockedDates = lazy(() => import('@/pages/admin/BlockedDates'))
const Settings = lazy(() => import('@/pages/admin/Settings'))

function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center gap-3 text-ink-muted" role="status">
      <Loader2 size={22} className="animate-spin text-clinic" aria-hidden="true" /> Loading…
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/admin" element={<AdminLogin />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/admin/overview" element={<Overview />} />
                <Route path="/admin/appointments" element={<Appointments />} />
                <Route path="/admin/services" element={<Services />} />
                <Route path="/admin/hours" element={<BusinessHours />} />
                <Route path="/admin/blocked" element={<BlockedDates />} />
                <Route path="/admin/settings" element={<Settings />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <SetupBanner />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}
