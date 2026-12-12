import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { businessNow, businessToday, dateKey, resolveTimeZone, DEFAULT_TIME_ZONE } from '@/lib/businessTime'
import type { ClinicSettings } from '@/types/database'

/**
 * The clinic settings row for the dashboard, plus "today" and "now" on the clinic's
 * clock — so the dashboard's Today, Upcoming and Past never depend on the device's time zone.
 */
interface AdminClinicState {
  settings: ClinicSettings | null
  loaded: boolean
  timeZone: string
  todayKey: string
  nowMinutes: () => number
  setSettings: (s: ClinicSettings) => void
  reload: () => void
}

const Ctx = createContext<AdminClinicState | undefined>(undefined)

export function AdminClinicProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ClinicSettings | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [key, setKey] = useState(0)

  useEffect(() => {
    let active = true
    supabase
      .from('clinic_settings')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('[clinic_settings]', error)
        setSettings((data as ClinicSettings | null) ?? null)
        setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [key])

  const timeZone = resolveTimeZone(settings) ?? DEFAULT_TIME_ZONE
  const todayKey = dateKey(businessToday(timeZone))
  const nowMinutes = useCallback(() => {
    const n = businessNow(timeZone)
    return n.getHours() * 60 + n.getMinutes()
  }, [timeZone])
  const reload = useCallback(() => setKey((k) => k + 1), [])

  const value = useMemo(
    () => ({ settings, loaded, timeZone, todayKey, nowMinutes, setSettings, reload }),
    [settings, loaded, timeZone, todayKey, nowMinutes, reload]
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAdminClinic() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAdminClinic must be used inside AdminClinicProvider')
  return ctx
}
