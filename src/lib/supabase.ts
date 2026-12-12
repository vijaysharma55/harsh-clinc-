import { createClient, type Session, type SupabaseClient, type User } from '@supabase/supabase-js'
import type {
  Appointment,
  AppointmentWithService,
  BlockedDate,
  BookedSlot,
  BusinessHours,
  ClinicSettings,
  Service,
} from '@/types/database'

// The two public values from Supabase → Connect (the Project URL and the publishable key).
// Never put a secret or service_role key here: everything in a Vite build is public.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

function isValidUrl(value: string) {
  if (!value) return false
  try {
    new URL(value)
    return !value.includes('PASTE_YOUR_')
  } catch {
    return false
  }
}

export const isSupabaseConfigured =
  isValidUrl(supabaseUrl) && Boolean(supabaseAnonKey) && !supabaseAnonKey.includes('PASTE_YOUR_')

function toDateKey(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function createMockSupabaseClient(): SupabaseClient {
  const nowIso = new Date().toISOString()

  const clinicSettings: ClinicSettings[] = [
    {
      id: 'clinic-1',
      clinic_name: 'Dental Clinic',
      clinic_email: 'appointments@dentalclinic.example',
      clinic_phone: '(555) 234-5678',
      clinic_address: '240 Maple Avenue, Suite 200',
      slot_interval_minutes: 30,
      booking_notice_hours: 2,
      time_zone: 'America/New_York',
      created_at: nowIso,
    },
  ]

  const services: Service[] = [
    {
      id: 'svc-checkup',
      name: 'Comprehensive Dental Checkup',
      description: 'Full oral examination, digital X-rays as needed, and a calm walk-through of your dental health.',
      duration_minutes: 45,
      price: 120,
      is_active: true,
      created_at: nowIso,
    },
    {
      id: 'svc-cleaning',
      name: 'Routine Cleaning & Polish',
      description: 'Gentle plaque and tartar removal, stain polishing, and tailored brushing guidance.',
      duration_minutes: 45,
      price: 110,
      is_active: true,
      created_at: nowIso,
    },
    {
      id: 'svc-whitening',
      name: 'In-Clinic Teeth Whitening',
      description: 'Safe, dentist-supervised brightening treatment with sensitivity care.',
      duration_minutes: 60,
      price: 295,
      is_active: true,
      created_at: nowIso,
    },
    {
      id: 'svc-filling',
      name: 'Tooth-Coloured Filling',
      description: 'Natural-looking composite restoration to repair a cavity or worn enamel.',
      duration_minutes: 45,
      price: 185,
      is_active: true,
      created_at: nowIso,
    },
    {
      id: 'svc-emergency',
      name: 'Same-Day Emergency Visit',
      description: 'Prompt assessment for toothache, swelling, or a chipped tooth to relieve discomfort.',
      duration_minutes: 30,
      price: 95,
      is_active: true,
      created_at: nowIso,
    },
    {
      id: 'svc-cosmetic',
      name: 'Cosmetic & Smile Consultation',
      description: 'Unrushed discussion of veneers, bonding, or alignment options with clear pricing.',
      duration_minutes: 30,
      price: 75,
      is_active: true,
      created_at: nowIso,
    },
  ]

  const businessHours: BusinessHours[] = [
    { id: 'bh-0', weekday: 0, is_open: false, start_time: null, end_time: null },
    { id: 'bh-1', weekday: 1, is_open: true, start_time: '09:00:00', end_time: '17:00:00' },
    { id: 'bh-2', weekday: 2, is_open: true, start_time: '09:00:00', end_time: '17:00:00' },
    { id: 'bh-3', weekday: 3, is_open: true, start_time: '09:00:00', end_time: '18:00:00' },
    { id: 'bh-4', weekday: 4, is_open: true, start_time: '09:00:00', end_time: '17:00:00' },
    { id: 'bh-5', weekday: 5, is_open: true, start_time: '09:00:00', end_time: '16:00:00' },
    { id: 'bh-6', weekday: 6, is_open: true, start_time: '09:00:00', end_time: '13:00:00' },
  ]

  const blockedDates: BlockedDate[] = []

  const appointments: Appointment[] = [
    {
      id: 'appt-1',
      full_name: 'Claire Bennett',
      email: 'claire.bennett@example.com',
      phone: '(555) 310-4421',
      service_id: 'svc-checkup',
      appointment_date: toDateKey(1),
      start_time: '10:00:00',
      end_time: '10:45:00',
      status: 'confirmed',
      notes: 'First visit at the clinic.',
      created_at: nowIso,
    },
    {
      id: 'appt-2',
      full_name: 'David Morales',
      email: 'david.morales@example.com',
      phone: '(555) 482-1903',
      service_id: 'svc-cleaning',
      appointment_date: toDateKey(2),
      start_time: '14:00:00',
      end_time: '14:45:00',
      status: 'pending',
      notes: null,
      created_at: nowIso,
    },
  ]

  const adminUsers = [{ id: 'admin-row-1', user_id: 'mock-admin-user' }]

  let currentSession: Session | null = null
  const authListeners = new Set<(event: string, session: Session | null) => void>()

  const makeUser = (email: string): User => ({
    id: 'mock-admin-user',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: nowIso,
    email,
  })

  const makeSession = (email: string): Session => ({
    access_token: 'mock-access-token',
    refresh_token: 'mock-refresh-token',
    expires_in: 3600,
    token_type: 'bearer',
    user: makeUser(email),
  })

  type TableMap = {
    clinic_settings: ClinicSettings
    services: Service
    business_hours: BusinessHours
    blocked_dates: BlockedDate
    appointments: Appointment
    admin_users: { id: string; user_id: string }
  }

  const tables: { [K in keyof TableMap]: TableMap[K][] } = {
    clinic_settings: clinicSettings,
    services,
    business_hours: businessHours,
    blocked_dates: blockedDates,
    appointments,
    admin_users: adminUsers,
  }

  const toMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return (h || 0) * 60 + (m || 0)
  }

  const hasOverlap = (date: string, start: string, end: string, ignoreId?: string) => {
    const s = toMinutes(start)
    const e = toMinutes(end)
    return appointments.some(
      (a) =>
        a.id !== ignoreId &&
        a.appointment_date === date &&
        (a.status === 'pending' || a.status === 'confirmed') &&
        s < toMinutes(a.end_time) &&
        e > toMinutes(a.start_time)
    )
  }

  const makeId = () => `mock-${Math.random().toString(36).slice(2, 10)}`

  function createQuery(table: keyof TableMap) {
    let op: 'select' | 'insert' | 'update' | 'delete' = 'select'
    let selectClause = '*'
    let payload: Record<string, unknown> | null = null
    const filters: Array<{ col: string; val: unknown }> = []
    const orders: Array<{ col: string; ascending: boolean }> = []
    let limitCount: number | null = null
    let mode: 'many' | 'single' | 'maybeSingle' = 'many'
    let returnRow = false

    const execute = async (): Promise<{ data: unknown; error: { code?: string; message: string } | null }> => {
      const rows = tables[table] as Array<Record<string, unknown>>

      if (op === 'insert' && payload) {
        if (table === 'appointments') {
          const d = String(payload.appointment_date ?? '')
          const st = String(payload.start_time ?? '')
          const et = String(payload.end_time ?? '')
          if (hasOverlap(d, st, et)) {
            return { data: null, error: { code: '23P01', message: 'That time overlaps another booking.' } }
          }
        }
        if (table === 'blocked_dates') {
          const d = String(payload.blocked_date ?? '')
          if (rows.some((r) => r.blocked_date === d)) {
            return { data: null, error: { code: '23505', message: 'This date is already blocked.' } }
          }
        }
        const created: Record<string, unknown> = {
          id: makeId(),
          created_at: new Date().toISOString(),
          ...payload,
        }
        rows.push(created)
        return { data: returnRow ? { ...created } : null, error: null }
      }

      if (op === 'update' && payload) {
        const matched = rows.filter((r) => filters.every((f) => r[f.col] === f.val))
        if (table === 'appointments') {
          for (const target of matched) {
            const nextStatus = (payload.status ?? target.status) as string
            if (nextStatus === 'pending' || nextStatus === 'confirmed') {
              const d = String(payload.appointment_date ?? target.appointment_date)
              const st = String(payload.start_time ?? target.start_time)
              const et = String(payload.end_time ?? target.end_time)
              if (hasOverlap(d, st, et, String(target.id))) {
                return { data: null, error: { code: '23P01', message: 'This time overlaps another booking.' } }
              }
            }
          }
        }
        const updated = matched.map((r) => Object.assign(r, payload))
        if (returnRow) {
          const resData = mode === 'single' || mode === 'maybeSingle' ? updated[0] ?? null : updated
          return { data: resData, error: null }
        }
        return { data: null, error: null }
      }

      if (op === 'delete') {
        for (let i = rows.length - 1; i >= 0; i--) {
          if (filters.every((f) => rows[i][f.col] === f.val)) {
            rows.splice(i, 1)
          }
        }
        return { data: null, error: null }
      }

      // SELECT
      let result = rows
        .filter((r) => filters.every((f) => r[f.col] === f.val))
        .map((r) => {
          const copy = { ...r }
          if (table === 'appointments' && selectClause.includes('services(')) {
            const svc = services.find((s) => s.id === copy.service_id)
            ;(copy as unknown as AppointmentWithService).services = svc
              ? { name: svc.name, duration_minutes: svc.duration_minutes }
              : null
          }
          return copy
        })

      if (orders.length) {
        result.sort((a, b) => {
          for (const o of orders) {
            const av = String(a[o.col] ?? '')
            const bv = String(b[o.col] ?? '')
            const cmp = av.localeCompare(bv)
            if (cmp !== 0) return o.ascending ? cmp : -cmp
          }
          return 0
        })
      }

      if (limitCount !== null) result = result.slice(0, limitCount)

      if (mode === 'single') {
        if (!result.length) return { data: null, error: { code: 'PGRST116', message: 'Row not found' } }
        return { data: result[0], error: null }
      }
      if (mode === 'maybeSingle') {
        return { data: result[0] ?? null, error: null }
      }
      return { data: result, error: null }
    }

    const builder = {
      select(cols = '*') {
        if (op === 'select') selectClause = cols
        else returnRow = true
        return builder
      },
      insert(data: Record<string, unknown>) {
        op = 'insert'
        payload = data
        return builder
      },
      update(data: Record<string, unknown>) {
        op = 'update'
        payload = data
        return builder
      },
      delete() {
        op = 'delete'
        return builder
      },
      eq(col: string, val: unknown) {
        filters.push({ col, val })
        return builder
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orders.push({ col, ascending: opts?.ascending ?? true })
        return builder
      },
      limit(n: number) {
        limitCount = n
        return builder
      },
      single() {
        mode = 'single'
        return execute()
      },
      maybeSingle() {
        mode = 'maybeSingle'
        return execute()
      },
      then<TResult1 = unknown, TResult2 = never>(
        onfulfilled?: ((value: { data: unknown; error: { code?: string; message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return execute().then(onfulfilled, onrejected)
      },
    }

    return builder
  }

  return {
    from(table: keyof TableMap) {
      return createQuery(table)
    },
    async rpc(fn: string, params?: { p_from?: string; p_to?: string }) {
      if (fn === 'get_booked_slots') {
        const from = params?.p_from ?? ''
        const to = params?.p_to ?? '9999-12-31'
        const slots: BookedSlot[] = appointments
          .filter(
            (a) =>
              (a.status === 'pending' || a.status === 'confirmed') &&
              a.appointment_date >= from &&
              a.appointment_date <= to
          )
          .map((a) => ({
            appointment_date: a.appointment_date,
            start_time: a.start_time,
            end_time: a.end_time,
          }))
        return { data: slots, error: null }
      }
      return { data: null, error: { code: 'PGRST202', message: `Unknown function ${fn}` } }
    },
    auth: {
      async getSession() {
        return { data: { session: currentSession }, error: null }
      },
      onAuthStateChange(callback: (event: string, session: Session | null) => void) {
        authListeners.add(callback)
        return {
          data: {
            subscription: {
              unsubscribe() {
                authListeners.delete(callback)
              },
            },
          },
        }
      },
      async signInWithPassword({ email }: { email: string; password: string }) {
        currentSession = makeSession(email)
        authListeners.forEach((cb) => cb('SIGNED_IN', currentSession))
        return { data: { user: currentSession.user, session: currentSession }, error: null }
      },
      async signOut() {
        currentSession = null
        authListeners.forEach((cb) => cb('SIGNED_OUT', null))
        return { error: null }
      },
    },
  } as unknown as SupabaseClient
}

let client: SupabaseClient
if (isSupabaseConfigured) {
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  })
} else {
  console.warn(
    '[Dental Clinic] Supabase is not configured — running with in-memory demo data.'
  )
  client = createMockSupabaseClient()
}

export const supabase = client
