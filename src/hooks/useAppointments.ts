import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { isOverlap, readableError } from '@/lib/dbErrors'
import type { AppointmentStatus, AppointmentWithService } from '@/types/database'

/** All appointments with their service, for the dashboard (admins only — RLS). */
export function useAppointments() {
  const [rows, setRows] = useState<AppointmentWithService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [key, setKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    supabase
      .from('appointments')
      .select('*, services(name, duration_minutes)')
      .order('appointment_date', { ascending: true })
      .order('start_time', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          console.error('[appointments]', error)
          setError(readableError(error, 'We couldn’t load appointments.'))
        } else {
          setError(null)
          setRows((data ?? []) as AppointmentWithService[])
        }
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [key])

  const reload = useCallback(() => setKey((k) => k + 1), [])

  /**
   * Save a change and only then show it. On failure the previous value stays on screen
   * and the database's message is returned (overlaps get a plain sentence).
   */
  const save = useCallback(
    async (id: string, patch: Partial<Pick<AppointmentWithService, 'status' | 'appointment_date' | 'start_time' | 'end_time'>>) => {
      const { error } = await supabase.from('appointments').update(patch).eq('id', id)
      if (error) {
        return isOverlap(error) ? 'This time overlaps another booking.' : readableError(error)
      }
      setRows((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))
      return null
    },
    []
  )

  const setStatus = useCallback((id: string, status: AppointmentStatus) => save(id, { status }), [save])

  return { rows, loading, error, reload, save, setStatus }
}

/** Upcoming first (soonest at the top), then past (most recent first). */
export function sortForOwner(rows: AppointmentWithService[], todayKey: string) {
  const upcoming = rows
    .filter((r) => r.appointment_date >= todayKey)
    .sort((a, b) => (a.appointment_date + a.start_time).localeCompare(b.appointment_date + b.start_time))
  const past = rows
    .filter((r) => r.appointment_date < todayKey)
    .sort((a, b) => (b.appointment_date + b.start_time).localeCompare(a.appointment_date + a.start_time))
  return { upcoming, past }
}
