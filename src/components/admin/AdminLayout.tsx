import { ReactNode, Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { CalendarClock, CalendarOff, ClipboardList, ExternalLink, LayoutGrid, LogOut, Menu, Settings, Stethoscope } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { AdminClinicProvider, useAdminClinic } from '@/hooks/useAdminClinic'
import { Dialog } from '@/components/ui/Dialog'
import { BrandMark } from '@/components/public/BrandMark'
import { SITE } from '@/config'

const NAV = [
  { to: '/admin/overview', label: 'Overview', icon: LayoutGrid },
  { to: '/admin/appointments', label: 'Appointments', icon: ClipboardList },
  { to: '/admin/services', label: 'Services', icon: Stethoscope },
  { to: '/admin/hours', label: 'Business hours', icon: CalendarClock },
  { to: '/admin/blocked', label: 'Blocked dates', icon: CalendarOff },
  { to: '/admin/settings', label: 'Clinic settings', icon: Settings },
]

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {NAV.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <NavLink
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[15px] transition-colors ${
                isActive ? 'bg-clinic-tint font-bold text-clinic-dark' : 'text-ink-muted hover:bg-band hover:text-ink'
              }`
            }
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function Shell() {
  const { user, signOut } = useAuth()
  const { settings } = useAdminClinic()
  const [menu, setMenu] = useState(false)
  const location = useLocation()
  const name = settings?.clinic_name?.trim() || SITE.fallbackName

  useEffect(() => setMenu(false), [location.pathname])

  const footer = (
    <div className="space-y-1 border-t border-line pt-4">
      <a href="/" target="_blank" rel="noreferrer" className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[15px] text-ink-muted hover:bg-band hover:text-ink">
        <ExternalLink size={18} aria-hidden="true" /> View website<span className="sr-only"> (opens in a new tab)</span>
      </a>
      <button type="button" onClick={() => void signOut()} className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] text-ink-muted hover:bg-band hover:text-ink">
        <LogOut size={18} aria-hidden="true" /> Sign out
      </button>
      {user?.email && <p className="truncate px-3 pt-2 text-[13px] text-ink-muted">Signed in as {user.email}</p>}
    </div>
  )

  return (
    <div className="min-h-screen bg-page lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:shadow-lift">
        Skip to content
      </a>
      <aside className="hidden border-r border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:px-4 lg:py-5">
        <div className="flex items-center gap-3 px-2 pb-6">
          <BrandMark className="h-8 w-8" />
          <div className="min-w-0">
            <p className="truncate font-display text-[16px] font-medium">{name}</p>
            <p className="text-[13px] text-ink-muted">Clinic dashboard</p>
          </div>
        </div>
        <nav aria-label="Dashboard" className="flex-1">
          <NavList />
        </nav>
        {footer}
      </aside>

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark className="h-8 w-8" />
          <p className="truncate font-display text-[16px] font-medium">{name}</p>
        </div>
        <button type="button" className="btn-quiet h-11 w-11 px-0" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}>
          <Menu size={22} aria-hidden="true" />
        </button>
      </header>
      <Dialog open={menu} onClose={() => setMenu(false)} title="Dashboard" variant="drawer">
        <nav aria-label="Dashboard">
          <NavList onNavigate={() => setMenu(false)} />
        </nav>
        <div className="mt-6">{footer}</div>
      </Dialog>

      <main id="admin-main" tabIndex={-1} className="min-w-0 px-4 pb-24 pt-6 outline-none sm:px-6 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-6xl">
          <Suspense fallback={<p role="status" className="py-10 text-ink-muted">Loading…</p>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  )
}

export function AdminLayout() {
  return (
    <AdminClinicProvider>
      <Shell />
    </AdminClinicProvider>
  )
}

/** Page title row used by every dashboard page. */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[28px] sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[16px] text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
