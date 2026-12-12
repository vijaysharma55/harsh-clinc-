import { FormEvent, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { BrandMark } from '@/components/public/BrandMark'

export default function AdminLogin() {
  const { user, isAdmin, loading, adminCheckFailed, signIn, signOut, recheck } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})

  if (user && isAdmin && !loading) return <Navigate to="/admin/overview" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const fe: typeof fieldErrors = {}
    if (!email.trim()) fe.email = 'Enter the email address of your Supabase Auth user.'
    if (!password) fe.password = 'Enter your password.'
    setFieldErrors(fe)
    if (fe.email || fe.password) {
      document.getElementById(fe.email ? 'login-email' : 'login-password')?.focus()
      return
    }
    setBusy(true)
    setError(null)
    const { error } = await signIn(email.trim(), password)
    setBusy(false)
    if (error) setError(/invalid login/i.test(error) ? 'That email and password don’t match an account.' : error)
  }

  const signedInNotAdmin = user && !isAdmin && !loading && !adminCheckFailed

  return (
    <main className="flex min-h-screen items-center justify-center bg-band px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="panel p-6 shadow-soft sm:p-8">
          <BrandMark className="h-10 w-10" />
          <h1 className="mt-5 text-[26px]">Clinic dashboard</h1>
          <p className="mt-1 text-[15px] text-ink-muted">Sign in to manage appointments, services and opening hours.</p>

          {loading && user ? (
            <p role="status" className="mt-6 flex items-center gap-2 text-ink-muted">
              <Loader2 size={18} className="animate-spin text-clinic" aria-hidden="true" /> Checking access…
            </p>
          ) : adminCheckFailed && user ? (
            <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger-soft p-4 text-danger">
              <p className="font-bold">We couldn’t check your access. Please try again.</p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-secondary" onClick={recheck}>
                  Try again
                </button>
                <button type="button" className="btn-quiet" onClick={() => void signOut()}>
                  Sign out
                </button>
              </div>
            </div>
          ) : signedInNotAdmin ? (
            <div role="alert" className="mt-6 rounded-xl border border-warn/30 bg-warn-soft p-4 text-ink">
              <p className="font-bold">You are signed in, but you are not authorized as an admin.</p>
              <p className="mt-1 text-[14px] text-ink-muted">
                Signed in as {user.email}. Add this user’s id to the admin_users table in Supabase, then sign in again.
              </p>
              <button type="button" className="btn-secondary mt-3" onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-6 space-y-5">
              {error && (
                <p role="alert" className="flex gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-[15px] font-bold text-danger">
                  <AlertCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0" /> {error}
                </p>
              )}
              <div>
                <label htmlFor="login-email" className="field-label">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                />
                {fieldErrors.email && (
                  <p id="login-email-error" className="field-error">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="login-password" className="field-label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="input pr-12"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-ink-muted hover:text-ink"
                    aria-label={show ? 'Hide password' : 'Show password'}
                    aria-pressed={show}
                  >
                    {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="login-password-error" className="field-error">
                    {fieldErrors.password}
                  </p>
                )}
              </div>
              <button type="submit" className="btn-primary h-[50px] w-full" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Signing in…
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>
          )}
        </div>
        <Link to="/" className="mt-5 inline-flex min-h-[44px] items-center gap-2 px-1 text-[15px] text-ink-muted hover:text-ink">
          <ArrowLeft size={16} aria-hidden="true" /> Back to the website
        </Link>
      </div>
    </main>
  )
}
