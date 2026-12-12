import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

/** Every dashboard page sits behind this: signed in AND listed in admin_users. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-page text-ink-muted" role="status">
        <Loader2 size={26} className="animate-spin text-clinic" aria-hidden="true" />
        <p>Checking access…</p>
      </div>
    )
  }
  // The sign-in page explains why (not signed in, not an admin, or the check failed).
  if (!user || !isAdmin) return <Navigate to="/admin" replace />
  return <>{children}</>
}
