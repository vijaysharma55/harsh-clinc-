import { useEffect, useId, useMemo, useState } from 'react'
import { Check, ChevronRight, Mail, Phone, Search, X } from 'lucide-react'
import { PageHeader } from '@/components/admin/AdminLayout'
import { EmptyState, ErrorState, LoadingRows } from '@/components/admin/States'
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog'
import { StatusBadge, STATUS_LABEL } from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/Toast'
import { useAdminClinic } from '@/hooks/useAdminClinic'
import { sortForOwner, useAppointments } from '@/hooks/useAppointments'
import { formatDateKey, formatDbTime, toDbTime, toMinutes } from '@/lib/time'
import { telHref } from '@/lib/links'
import type { AppointmentStatus, AppointmentWithService } from '@/types/database'

const STATUSES: AppointmentStatus[] = ['pending', 'confirmed', 'completed', 'cancelled']
type When = 'upcoming' | 'past' | 'all'

export default function Appointments() {
  const { rows, loading, error, reload, save, setStatus } = useAppointments()
  const { todayKey } = useAdminClinic()
  const notify = useToast()
  const [status, setStatusFilter] = useState<AppointmentStatus | 'all'>('all')
  const [when, setWhen] = useState<When>('upcoming')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const searchId = useId()

  const { upcoming, past } = useMemo(() => sortForOwner(rows, todayKey), [rows, todayKey])
  const pool = when === 'upcoming' ? upcoming : when === 'past' ? past : [...upcoming, ...past]
  const q = query.trim().toLowerCase()
  const visible = pool.filter(
    (r) =>
      (status === 'all' || r.status === status) &&
      (!q ||
        r.full_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phone.replace(/[^0-9]/g, '').includes(q.replace(/[^0-9]/g, '') || '\u0000'))
  )
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: pool.length }
    for (const s of STATUSES) c[s] = pool.filter((r) => r.status === s).length
    return c
  }, [pool])

  const change = async (row: AppointmentWithService, next: AppointmentStatus) => {
    setBusyId(row.id)
    const err = await setStatus(row.id, next)
    setBusyId(null)
    if (err) notify('error', err)
    else notify('success', `${row.full_name}: ${STATUS_LABEL(next).toLowerCase()}.`)
    return err
  }

  const open = rows.find((r) => r.id === openId) ?? null
  const cancelling = rows.find((r) => r.id === cancelId) ?? null

  return (
    <>
      <PageHeader title="Appointments" description="New requests arrive as pending. Only your action confirms one." />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 rounded-full bg-band p-1" role="group" aria-label="Show">
          {(['upcoming', 'past', 'all'] as When[]).map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={when === w}
              onClick={() => setWhen(w)}
              className={`min-h-[40px] flex-1 rounded-full px-4 text-[14px] capitalize transition-colors lg:flex-none ${
                when === w ? 'bg-white font-bold text-ink shadow-soft' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
        <div className="relative lg:w-80">
          <label htmlFor={searchId} className="sr-only">
            Search by name, email or phone
          </label>
          <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email or phone"
            className="input pl-10"
          />
        </div>
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by status">
        {(['all', ...STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatusFilter(s)}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 text-[14px] transition-colors ${
              status === s ? 'border-clinic bg-clinic text-white' : 'border-line bg-white text-ink hover:border-clinic'
            }`}
          >
            {s === 'all' ? 'All' : STATUS_LABEL(s)}
            <span className={`tnum rounded-full px-1.5 text-[12px] ${status === s ? 'bg-clinic-deep text-white' : 'bg-band text-ink-muted'}`}>{counts[s]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingRows label="Loading appointments…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : rows.length === 0 ? (
        <EmptyState title="No requests yet." body="Share your booking page link. New requests will appear here as pending." />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Nothing matches these filters."
          action={
            <button type="button" className="btn-secondary" onClick={() => { setStatusFilter('all'); setQuery(''); setWhen('all') }}>
              Show all appointments
            </button>
          }
        />
      ) : (
        <>
          {/* Wide screens: a readable table. */}
          <div className="panel hidden overflow-hidden lg:block">
            <table className="w-full text-left text-[15px]">
              <caption className="sr-only">Appointments</caption>
              <thead className="bg-band text-[13px] uppercase tracking-[0.08em] text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Patient</th>
                  <th scope="col" className="px-4 py-3 font-bold">Visit</th>
                  <th scope="col" className="px-4 py-3 font-bold">When</th>
                  <th scope="col" className="px-4 py-3 font-bold">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-4 py-3.5">
                      <button type="button" onClick={() => setOpenId(r.id)} className="text-left font-bold text-ink underline-offset-4 hover:text-clinic hover:underline">
                        {r.full_name}
                      </button>
                      <p className="text-[14px] text-ink-muted">{r.email}</p>
                      <p className="tnum text-[14px] text-ink-muted">{r.phone}</p>
                      {r.notes && <p className="mt-1 line-clamp-2 max-w-xs text-[14px] italic text-ink-muted">“{r.notes}”</p>}
                    </td>
                    <td className="px-4 py-3.5">{r.services?.name ?? 'Service removed'}</td>
                    <td className="tnum px-4 py-3.5">
                      <p className={r.appointment_date === todayKey ? 'font-bold text-clinic' : ''}>
                        {r.appointment_date === todayKey ? 'Today' : formatDateKey(r.appointment_date, 'withYear')}
                      </p>
                      <p className="text-[14px] text-ink-muted">
                        {formatDbTime(r.start_time)} – {formatDbTime(r.end_time)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <RowActions row={r} busy={busyId === r.id} onChange={change} onCancel={setCancelId} onOpen={setOpenId} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones and tablets: stacked cards. */}
          <ul className="space-y-3 lg:hidden">
            {visible.map((r) => (
              <li key={r.id} className="panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button type="button" onClick={() => setOpenId(r.id)} className="min-h-[32px] text-left font-bold text-ink underline-offset-4 hover:text-clinic hover:underline">
                      {r.full_name}
                    </button>
                    <p className="text-[15px] text-ink-muted">{r.services?.name ?? 'Service removed'}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <p className="tnum mt-3 text-[15px]">
                  <span className={r.appointment_date === todayKey ? 'font-bold text-clinic' : 'font-bold'}>
                    {r.appointment_date === todayKey ? 'Today' : formatDateKey(r.appointment_date, 'withYear')}
                  </span>{' '}
                  · {formatDbTime(r.start_time)} – {formatDbTime(r.end_time)}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-4 text-[14px]">
                  <a href={`mailto:${r.email}`} className="inline-flex min-h-[36px] items-center gap-1.5 break-all text-clinic">
                    <Mail size={14} aria-hidden="true" /> {r.email}
                  </a>
                  <a href={telHref(r.phone)} className="tnum inline-flex min-h-[36px] items-center gap-1.5 text-clinic">
                    <Phone size={14} aria-hidden="true" /> {r.phone}
                  </a>
                </div>
                {r.notes && <p className="mt-2 rounded-lg bg-band px-3 py-2 text-[14px] text-ink-muted">“{r.notes}”</p>}
                <div className="mt-3 border-t border-line pt-3">
                  <RowActions row={r} busy={busyId === r.id} onChange={change} onCancel={setCancelId} onOpen={setOpenId} stretch />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(cancelling)}
        title="Cancel this appointment?"
        description={
          cancelling
            ? `${cancelling.full_name} · ${formatDateKey(cancelling.appointment_date)} at ${formatDbTime(cancelling.start_time)}. The time becomes free for other patients. Let the patient know yourself — no message is sent.`
            : ''
        }
        confirmLabel="Cancel appointment"
        busy={Boolean(cancelling && busyId === cancelling.id)}
        onClose={() => setCancelId(null)}
        onConfirm={async () => {
          if (!cancelling) return
          const err = await change(cancelling, 'cancelled')
          if (!err) setCancelId(null)
        }}
      />

      <DetailsDrawer row={open} onClose={() => setOpenId(null)} save={save} />
    </>
  )
}

function RowActions({
  row,
  busy,
  onChange,
  onCancel,
  onOpen,
  stretch = false,
}: {
  row: AppointmentWithService
  busy: boolean
  onChange: (r: AppointmentWithService, s: AppointmentStatus) => Promise<string | null>
  onCancel: (id: string) => void
  onOpen: (id: string) => void
  stretch?: boolean
}) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${stretch ? '' : 'justify-end'}`}>
      {row.status === 'pending' && (
        <button type="button" disabled={busy} onClick={() => void onChange(row, 'confirmed')} className="btn-primary min-h-[40px] px-4 text-[14px]">
          <Check size={15} aria-hidden="true" /> Confirm<span className="sr-only"> {row.full_name}</span>
        </button>
      )}
      {row.status === 'confirmed' && (
        <button type="button" disabled={busy} onClick={() => void onChange(row, 'completed')} className="btn-secondary min-h-[40px] px-4 text-[14px]">
          Mark completed<span className="sr-only"> for {row.full_name}</span>
        </button>
      )}
      {(row.status === 'pending' || row.status === 'confirmed') && (
        <button type="button" disabled={busy} onClick={() => onCancel(row.id)} className="btn-quiet min-h-[40px] px-3 text-[14px] text-danger hover:bg-danger-soft">
          <X size={15} aria-hidden="true" /> Cancel<span className="sr-only"> {row.full_name}’s appointment</span>
        </button>
      )}
      <button type="button" onClick={() => onOpen(row.id)} className="btn-quiet min-h-[40px] px-3 text-[14px]">
        Details<span className="sr-only"> for {row.full_name}</span>
        <ChevronRight size={15} aria-hidden="true" />
      </button>
    </div>
  )
}

function DetailsDrawer({
  row,
  onClose,
  save,
}: {
  row: AppointmentWithService | null
  onClose: () => void
  save: ReturnType<typeof useAppointments>['save']
}) {
  const notify = useToast()
  const [status, setStatus] = useState<AppointmentStatus>('pending')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  useEffect(() => {
    if (!row) return
    setStatus(row.status)
    setDate(row.appointment_date)
    setTime(row.start_time.slice(0, 5))
    setError(null)
  }, [row])

  if (!row) return <Dialog open={false} onClose={onClose} title="" />

  const duration = row.services?.duration_minutes ?? toMinutes(row.end_time) - toMinutes(row.start_time)
  const moved = date !== row.appointment_date || time !== row.start_time.slice(0, 5)
  const dirty = moved || status !== row.status

  const doSave = async () => {
    if (!date || !/^\d{2}:\d{2}$/.test(time)) {
      setError('Choose a date and a start time.')
      return
    }
    const start = toMinutes(time)
    const end = start + duration
    if (end > 24 * 60) {
      setError('This visit would run past midnight. Choose an earlier time.')
      return
    }
    setSaving(true)
    setError(null)
    const err = await save(row.id, {
      status,
      ...(moved ? { appointment_date: date, start_time: toDbTime(start), end_time: toDbTime(end) } : {}),
    })
    setSaving(false)
    if (err) {
      setError(err)
      return
    }
    notify('success', 'Saved.')
    onClose()
  }

  // One-tap status changes; the drawer stays open and shows the saved status.
  const quick = async (next: AppointmentStatus) => {
    setSaving(true)
    setError(null)
    const err = await save(row.id, { status: next })
    setSaving(false)
    if (err) setError(err)
    else notify('success', `${row.full_name}: ${STATUS_LABEL(next).toLowerCase()}.`)
  }

  return (
    <>
      <Dialog
        open
        variant="drawer"
        onClose={onClose}
        title={row.full_name}
        description={`${row.services?.name ?? 'Service removed'} · requested ${new Date(row.created_at).toLocaleDateString()}`}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!dirty || saving}
              onClick={() => (status === 'cancelled' && row.status !== 'cancelled' ? setConfirmCancel(true) : void doSave())}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </>
        }
      >
        <dl className="grid grid-cols-1 gap-4 text-[15px]">
          <div>
            <dt className="text-[13px] uppercase tracking-[0.08em] text-ink-muted">Contact</dt>
            <dd className="mt-1 space-y-1">
              <a href={`mailto:${row.email}`} className="block break-all text-clinic hover:underline">
                {row.email}
              </a>
              <a href={telHref(row.phone)} className="tnum block text-clinic hover:underline">
                {row.phone}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-[13px] uppercase tracking-[0.08em] text-ink-muted">Message from the patient</dt>
            <dd className="mt-1 whitespace-pre-wrap text-ink">{row.notes || <span className="text-ink-muted">None</span>}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Quick actions">
          <StatusBadge status={row.status} />
          {row.status === 'pending' && (
            <button type="button" className="btn-primary min-h-[40px] px-4 text-[14px]" disabled={saving} onClick={() => void quick('confirmed')}>
              Confirm
            </button>
          )}
          {row.status === 'confirmed' && (
            <button type="button" className="btn-secondary min-h-[40px] px-4 text-[14px]" disabled={saving} onClick={() => void quick('completed')}>
              Mark completed
            </button>
          )}
          {(row.status === 'pending' || row.status === 'confirmed') && (
            <button
              type="button"
              className="btn-quiet min-h-[40px] text-[14px] text-danger hover:bg-danger-soft"
              disabled={saving}
              onClick={() => {
                setStatus('cancelled')
                setConfirmCancel(true)
              }}
            >
              Cancel appointment
            </button>
          )}
        </div>

        <div className="mt-6 space-y-5 border-t border-line pt-6">
          {error && (
            <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-[15px] font-bold text-danger">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="ap-status" className="field-label">
              Status
            </label>
            <select id="ap-status" className="input" value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL(s)}
                </option>
              ))}
            </select>
          </div>
          <fieldset>
            <legend className="field-label">Date and time</legend>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ap-date" className="mb-1 block text-[14px] text-ink-muted">
                  Date
                </label>
                <input id="ap-date" type="date" className="input tnum" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <label htmlFor="ap-time" className="mb-1 block text-[14px] text-ink-muted">
                  Start time
                </label>
                <input id="ap-time" type="time" step={300} className="input tnum" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
            </div>
            <p className="field-hint">
              Ends {formatDbTime(toDbTime(toMinutes(time || row.start_time) + duration))} ({duration} min). As the owner you can book
              outside opening hours; overlapping bookings are refused.
            </p>
          </fieldset>
        </div>
      </Dialog>
      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this appointment?"
        description="The time becomes free for other patients. Let the patient know yourself — no message is sent."
        confirmLabel="Cancel appointment"
        busy={saving}
        onClose={() => {
          setConfirmCancel(false)
          if (row.status !== 'cancelled') setStatus(row.status)
        }}
        onConfirm={async () => {
          setConfirmCancel(false)
          await doSave()
        }}
      />
    </>
  )
}
