import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/admin/AdminLayout'
import { EmptyState, ErrorState, LoadingRows } from '@/components/admin/States'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useAdminClinic } from '@/hooks/useAdminClinic'
import { supabase } from '@/lib/supabase'
import { readableError } from '@/lib/dbErrors'
import { formatDateKey } from '@/lib/time'
import type { BlockedDate } from '@/types/database'

export default function BlockedDates() {
  const notify = useToast()
  const { todayKey } = useAdminClinic()
  const [rows, setRows] = useState<BlockedDate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [date, setDate] = useState('')
  const [reason, setReason] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<BlockedDate | null>(null)
  const [busy, setBusy] = useState(false)
  const [showPast, setShowPast] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('blocked_dates').select('*').order('blocked_date', { ascending: true })
    if (error) setError(readableError(error, 'We couldn’t load blocked dates.'))
    else {
      setError(null)
      setRows((data ?? []) as BlockedDate[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFieldError('Choose a date.')
      document.getElementById('bd-date')?.focus()
      return
    }
    if (rows.some((r) => r.blocked_date === date)) {
      setFieldError('This date is already blocked.')
      document.getElementById('bd-date')?.focus()
      return
    }
    setAdding(true)
    const { data, error } = await supabase.from('blocked_dates').insert({ blocked_date: date, reason: reason.trim() || null }).select().single()
    setAdding(false)
    if (error || !data) {
      setFieldError(error?.code === '23505' ? 'This date is already blocked.' : readableError(error))
      return
    }
    setRows((list) => [...list, data as BlockedDate].sort((a, b) => a.blocked_date.localeCompare(b.blocked_date)))
    setDate('')
    setReason('')
    setFieldError(null)
    notify('success', `${formatDateKey(date)} is blocked.`)
  }

  const remove = async () => {
    if (!removing) return
    setBusy(true)
    const { error } = await supabase.from('blocked_dates').delete().eq('id', removing.id)
    setBusy(false)
    if (error) return notify('error', readableError(error))
    setRows((list) => list.filter((r) => r.id !== removing.id))
    notify('success', `${formatDateKey(removing.blocked_date)} is open for requests again.`)
    setRemoving(null)
  }

  const upcoming = rows.filter((r) => r.blocked_date >= todayKey)
  const past = rows.filter((r) => r.blocked_date < todayKey).reverse()

  return (
    <>
      <PageHeader
        title="Blocked dates"
        description="Holidays, training days or closures. Patients can’t request a time on a blocked date. Existing appointments on that date are not cancelled automatically."
      />

      <form onSubmit={add} noValidate className="panel mb-6 grid grid-cols-1 gap-4 p-4 sm:grid-cols-[200px_1fr_auto] sm:items-end sm:p-5">
        <div>
          <label htmlFor="bd-date" className="field-label">
            Date
          </label>
          <input
            id="bd-date"
            type="date"
            min={todayKey}
            className="input tnum"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              setFieldError(null)
            }}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? 'bd-date-error' : undefined}
          />
        </div>
        <div>
          <label htmlFor="bd-reason" className="field-label">
            Reason <span className="font-normal text-ink-muted">(optional, visible to visitors)</span>
          </label>
          <input id="bd-reason" className="input" value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} placeholder="For example: Public holiday" />
        </div>
        <button type="submit" className="btn-primary" disabled={adding}>
          <Plus size={17} aria-hidden="true" /> {adding ? 'Adding…' : 'Block date'}
        </button>
        {fieldError && (
          <p id="bd-date-error" role="alert" className="field-error sm:col-span-3">
            {fieldError}
          </p>
        )}
      </form>

      {loading ? (
        <LoadingRows rows={3} label="Loading blocked dates…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : upcoming.length === 0 && past.length === 0 ? (
        <EmptyState title="No blocked dates." body="Add a date above when the clinic is closed, so patients can’t request it." />
      ) : (
        <>
          <h2 className="mb-3 text-[18px]">Coming up</h2>
          {upcoming.length === 0 ? (
            <p className="panel px-5 py-4 text-ink-muted">No upcoming blocked dates.</p>
          ) : (
            <DateList rows={upcoming} onRemove={setRemoving} />
          )}
          {past.length > 0 && (
            <div className="mt-6">
              <button type="button" className="btn-quiet -ml-3" aria-expanded={showPast} onClick={() => setShowPast((s) => !s)}>
                {showPast ? 'Hide' : 'Show'} past dates ({past.length})
              </button>
              {showPast && (
                <div className="mt-2">
                  <DateList rows={past} onRemove={setRemoving} />
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="Remove this blocked date?"
        description={removing ? `${formatDateKey(removing.blocked_date)} becomes open for online requests again (if it is a working day).` : ''}
        confirmLabel="Remove"
        busy={busy}
        onClose={() => setRemoving(null)}
        onConfirm={() => void remove()}
      />
    </>
  )
}

function DateList({ rows, onRemove }: { rows: BlockedDate[]; onRemove: (r: BlockedDate) => void }) {
  return (
    <ul className="panel divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-4 p-4 sm:px-5">
          <div className="min-w-0">
            <p className="tnum font-bold">{formatDateKey(r.blocked_date, 'withYear')}</p>
            <p className="truncate text-[15px] text-ink-muted">{r.reason || 'No reason given'}</p>
          </div>
          <button type="button" className="btn-quiet min-h-[40px] shrink-0 text-[14px] text-danger hover:bg-danger-soft" onClick={() => onRemove(r)}>
            <Trash2 size={15} aria-hidden="true" /> Remove<span className="sr-only"> {formatDateKey(r.blocked_date)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
