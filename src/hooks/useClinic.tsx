import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { businessToday, dateKey, isValidTimeZone, resolveTimeZone } from '@/lib/businessTime'
import { isMissingFunction, isMissingTable, type DbError } from '@/lib/dbErrors'
import type { BlockedDate, BookedSlot, BusinessHours, ClinicSettings, Service } from '@/types/database'

/**
 * Everything the public site reads, loaded once and shared by the header, hero,
 * services, visit band, booking and footer.
 *
 * setup:
 *  - 'ready'         booking works
 *  - 'not-set-up'    a new database: the Full Setup SQL has not been run (PGRST205 / 42P01)
 *  - 'needs-update'  an older database: no get_booked_slots (PGRST202) or no time_zone
 *  - 'bad-time-zone' the settings row has a time zone that is not a real IANA name
 *  - 'error'         something else failed (network, permissions); Try again
 */
export type SetupState = 'loading' | 'ready' | 'not-set-up' | 'needs-update' | 'bad-time-zone' | 'error'

export type BusyState =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; slots: BookedSlot[]; from: string; to: string }
  | { status: 'error' }

interface ClinicState {
  setup: SetupState
  settings: ClinicSettings | null
  services: Service[]
  hours: BusinessHours[]
  blocked: BlockedDate[]
  /** The clinic's IANA time zone, once known to be valid. */
  timeZone: string | null
  busy: BusyState
  reload: () => void
  reloadBusy: () => void
}

const ClinicContext = createContext<ClinicState | undefined>(undefined)

/** How far ahead busy times are fetched (get_booked_slots returns at most 62 days). */
const BUSY_WINDOW_DAYS = 45

export function ClinicProvider({ children }: { children: ReactNode }) {
  const [setup, setSetup] = useState<SetupState>('loading')
  const [settings, setSettings] = useState<ClinicSettings | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [hours, setHours] = useState<BusinessHours[]>([])
  const [blocked, setBlocked] = useState<BlockedDate[]>([])
  const [timeZone, setTimeZone] = useState<string | null>(null)
  const [busy, setBusy] = useState<BusyState>({ status: 'idle' })
  const [reloadKey, setReloadKey] = useState(0)
  const [busyKey, setBusyKey] = useState(0)

  useEffect(() => {
    let active = true
    setSetup('loading')
    Promise.all([
      supabase.from('clinic_settings').select('*').order('created_at', { ascending: true }).limit(1).maybeSingle(),
      supabase.from('services').select('*').eq('is_active', true).order('created_at', { ascending: true }).order('name', { ascending: true }),
      supabase.from('business_hours').select('*').order('weekday', { ascending: true }),
      supabase.from('blocked_dates').select('*').order('blocked_date', { ascending: true }),
    ]).then(([s, sv, h, b]) => {
      if (!active) return
      const errors = [s.error, sv.error, h.error, b.error].filter(Boolean) as DbError[]
      if (errors.some(isMissingTable)) return setSetup('not-set-up')
      if (errors.length) {
        console.error('[clinic] load failed', errors)
        return setSetup('error')
      }
      const row = (s.data ?? null) as ClinicSettings | null
      setSettings(row)
      setServices(sortServices((sv.data ?? []) as Service[]))
      setHours((h.data ?? []) as BusinessHours[])
      setBlocked((b.data ?? []) as BlockedDate[])
      const zone = resolveTimeZone(row)
      if (zone) {
        setTimeZone(zone)
        setSetup('ready')
      } else if (row && row.time_zone && String(row.time_zone).trim() && !isValidTimeZone(row.time_zone)) {
        setSetup('bad-time-zone')
      } else {
        // The settings row exists but has no time_zone: an older version of the setup SQL.
        setSetup('needs-update')
      }
    }, (err) => {
      if (!active) return
      console.error('[clinic] load failed', err)
      setSetup('error')
    })
    return () => {
      active = false
    }
  }, [reloadKey])

  // Busy times (never names or contact details) for the booking calendar.
  useEffect(() => {
    if (setup !== 'ready' || !timeZone) return
    let active = true
    const today = businessToday(timeZone)
    const from = dateKey(today)
    const to = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + BUSY_WINDOW_DAYS))
    setBusy({ status: 'loading' })
    supabase.rpc('get_booked_slots', { p_from: from, p_to: to }).then(({ data, error }) => {
      if (!active) return
      if (error) {
        if (isMissingFunction(error)) {
          setSetup('needs-update')
          return
        }
        console.error('[clinic] busy times failed', error)
        setBusy({ status: 'error' })
        return
      }
      setBusy({ status: 'ready', slots: (data ?? []) as BookedSlot[], from, to })
    }, () => active && setBusy({ status: 'error' }))
    return () => {
      active = false
    }
  }, [setup, timeZone, busyKey])

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])
  const reloadBusy = useCallback(() => setBusyKey((k) => k + 1), [])

  const value = useMemo<ClinicState>(
    () => ({ setup, settings, services, hours, blocked, timeZone, busy, reload, reloadBusy }),
    [setup, settings, services, hours, blocked, timeZone, busy, reload, reloadBusy]
  )
  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>
}

export function useClinic() {
  const ctx = useContext(ClinicContext)
  if (!ctx) throw new Error('useClinic must be used inside ClinicProvider')
  return ctx
}

/** Routine visits first (checkups and cleanings), then everything else in the owner's order. */
export function sortServices(list: Service[]): Service[] {
  const routine = (s: Service) => (/check-?up|exam|clean|hygien/i.test(s.name) ? 0 : 1)
  return [...list].sort((a, b) => routine(a) - routine(b))
}

/** The pieces of the clinic's identity, with honest fallbacks (nothing invented). */
export function useClinicIdentity() {
  const { settings } = useClinic()
  return {
    name: settings?.clinic_name?.trim() || '',
    phone: settings?.clinic_phone?.trim() || '',
    email: settings?.clinic_email?.trim() || '',
    address: settings?.clinic_address?.trim() || '',
  }
}
