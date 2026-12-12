import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { PageHeader } from '@/components/admin/AdminLayout'
import { EmptyState, ErrorState, LoadingRows } from '@/components/admin/States'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/Toast'
import { useAdminClinic } from '@/hooks/useAdminClinic'
import { sortForOwner, useAppointments } from '@/hooks/useAppointments'
import { supabase } from '@/lib/supabase'
import { formatDateKey, formatDbTime, toMinutes } from '@/lib/time'
import type { AppointmentWithService } from '@/types/database'

export default function Overview() {
  const { rows, loading, error, reload, setStatus } = useAppointments()
  const { todayKey, nowMinutes, settings } = useAdminClinic()
  const notify = useToast()
  const [activeServices, setActiveServices] = useState<number | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('services')
      .select('id')
      .eq('is_active', true)
      .then(({ data, error }) => setActiveServices(error ? null : (data ?? []).length))
  }, [])

  const stats = useMemo(() => {
    const { upcoming } = sortForOwner(rows, todayKey)
    const now = nowMinutes()
    const ahead = upcoming.filter((r) => r.appointment_date > todayKey || toMinutes(r.end_time) > now)
    const monthPrefix = todayKey.slice(0, 7)
    return {
      pending: ahead.filter((r) => r.status === 'pending'),
      confirmed: ahead.filter((r) => r.status === 'confirmed'),
      today: rows
        .filter((r) => r.appointment_date === todayKey && (r.status === 'pending' || r.status === 'confirmed' || r.status === 'completed'))
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
      completedMonth: rows.filter((r) => r.status === 'completed' && r.appointment_date.startsWith(monthPrefix)).length,
    }
  }, [rows, todayKey, nowMinutes])

  const confirm = async (r: AppointmentWithService) => {
    setBusyId(r.id)
    const err = await setStatus(r.id, 'confirmed')
    setBusyId(null)
    notify(err ? 'error' : 'success', err ?? `${r.full_name}: confirmed.`)
  }

  const zoneHint = settings?.time_zone === 'America/New_York'

  return (
    <>
      <PageHeader
        title="Overview"
        description={`Today is ${formatDateKey(todayKey)} on the clinic’s clock.`}
        actions={
          <a href="/#book" target="_blank" rel="noreferrer" className="btn-secondary">
            Open booking page<span className="sr-only"> (opens in a new tab)</span>
          </a>
        }
      />

      {zoneHint && (
        <p className="mb-6 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-[15px] text-ink">
          Your time zone is still the sample default (America/New_York).{' '}
          <Link to="/admin/settings" className="font-bold text-clinic underline underline-offset-4">
            Check it in Clinic settings
          </Link>
          .
        </p>
      )}

      {loading ? (
        <LoadingRows label="Loading the overview…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="At a glance">
            <Metric label="Waiting for your reply" value={stats.pending.length} accent={stats.pending.length > 0} to="/admin/appointments" />
            <Metric label="Upcoming confirmed" value={stats.confirmed.length} to="/admin/appointments" />
            <Metric label="Completed this month" value={stats.completedMonth} />
            <Metric label="Active services" value={activeServices ?? '—'} to="/admin/services" />
          </ul>

          <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section aria-labelledby="ov-pending" className="panel p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 id="ov-pending" className="text-[19px]">
                  New requests
                </h2>
                <Link to="/admin/appointments" className="btn-quiet min-h-[40px] text-[14px]">
                  All appointments <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
              {stats.pending.length === 0 ? (
                <p className="mt-4 rounded-xl bg-band px-4 py-3 text-[15px] text-ink-muted">
                  {rows.length === 0 ? 'No requests yet. Share your booking page link.' : 'You’re all caught up — no requests waiting.'}
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {stats.pending.slice(0, 6).map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="font-bold">{r.full_name}</p>
                        <p className="tnum text-[14px] text-ink-muted">
                          {r.services?.name} · {r.appointment_date === todayKey ? 'Today' : formatDateKey(r.appointment_date, 'short')},{' '}
                          {formatDbTime(r.start_time)}
                        </p>
                      </div>
                      <button type="button" disabled={busyId === r.id} onClick={() => void confirm(r)} className="btn-primary min-h-[40px] px-4 text-[14px]">
                        <Check size={15} aria-hidden="true" /> Confirm<span className="sr-only"> {r.full_name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="ov-today" className="panel p-5 sm:p-6">
              <h2 id="ov-today" className="text-[19px]">
                Today’s schedule
              </h2>
              {stats.today.length === 0 ? (
                <p className="mt-4 rounded-xl bg-band px-4 py-3 text-[15px] text-ink-muted">No appointments today.</p>
              ) : (
                <ol className="mt-3 divide-y divide-line">
                  {stats.today.map((r) => (
                    <li key={r.id} className="grid grid-cols-[84px_1fr_auto] items-center gap-3 py-3">
                      <span className="tnum font-display text-[15px] font-medium">{formatDbTime(r.start_time)}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{r.full_name}</span>
                        <span className="block truncate text-[14px] text-ink-muted">{r.services?.name}</span>
                      </span>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          {rows.length === 0 && (
            <div className="mt-8">
              <EmptyState
                title="Your dashboard is ready."
                body="When patients send a request from your website, it appears here as pending until you confirm it."
              />
            </div>
          )}
        </>
      )}
    </>
  )
}

function Metric({ label, value, accent = false, to }: { label: string; value: number | string; accent?: boolean; to?: string }) {
  const body = (
    <>
      <span className="block text-[14px] text-ink-muted">{label}</span>
      <span className={`tnum mt-2 block font-display text-[34px] font-medium leading-none ${accent ? 'text-clinic' : 'text-ink'}`}>{value}</span>
    </>
  )
  return to ? (
    <li>
    <Link to={to} className={`panel block p-5 transition-colors hover:border-clinic ${accent ? 'border-clinic/40 bg-clinic-tint/40' : ''}`}>
      {body}
    </Link>
    </li>
  ) : (
    <li className="panel p-5">{body}</li>
  )
}
