import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/**
 * Owner sign-in with Supabase Auth. Admin access is decided ONLY by a row in
 * admin_users whose user_id equals the signed-in user's id — never by email,
 * and never by hiding buttons. The database's Row Level Security enforces the
 * same rule on every query, so this check is for the interface, not the security.
 */
interface AuthState {
  session: Session | null
  user: User | null
  isAdmin: boolean
  /** True while the session or the admin check is still loading. */
  loading: boolean
  /** The admin check itself failed (network or setup), so we can't say either way. */
  adminCheckFailed: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  recheck: () => void
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [adminCheckFailed, setAdminCheckFailed] = useState(false)
  const checkedFor = useRef<string | null>(null)

  const checkAdmin = useCallback(async (userId: string | null, force = false) => {
    if (!userId) {
      checkedFor.current = null
      setIsAdmin(false)
      setAdminCheckFailed(false)
      return
    }
    if (!force && checkedFor.current === userId) return
    setChecking(true)
    const { data, error } = await supabase.from('admin_users').select('id').eq('user_id', userId).maybeSingle()
    if (error) {
      console.error('[auth] admin check failed', error)
      checkedFor.current = null
      setIsAdmin(false)
      setAdminCheckFailed(true)
    } else {
      checkedFor.current = userId
      setIsAdmin(Boolean(data))
      setAdminCheckFailed(false)
    }
    setChecking(false)
  }, [])

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      setSession(data.session)
      await checkAdmin(data.session?.user.id ?? null)
      if (mounted) setSessionLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      // Never await another Supabase call inside this callback: it can deadlock the
      // client (the dashboard would hang on "Checking access" after a reload). Run it just after.
      setTimeout(() => {
        if (!mounted) return
        setSession(next)
        void checkAdmin(next?.user.id ?? null)
      }, 0)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [checkAdmin])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? error.message : null }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    checkedFor.current = null
    setIsAdmin(false)
  }, [])

  const recheck = useCallback(() => {
    void checkAdmin(session?.user.id ?? null, true)
  }, [checkAdmin, session])

  const value = useMemo<AuthState>(
    () => ({
      session,
      user: session?.user ?? null,
      isAdmin,
      loading: sessionLoading || checking,
      adminCheckFailed,
      signIn,
      signOut,
      recheck,
    }),
    [session, isAdmin, sessionLoading, checking, adminCheckFailed, signIn, signOut, recheck]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
