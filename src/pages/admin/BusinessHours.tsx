import { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '@/components/admin/AdminLayout'
import { ErrorState, LoadingRows } from '@/components/admin/States'
import { useToast } from '@/components/ui/Toast'
import { supabase } from '@/lib/supabase'
import { readableError } from '@/lib/dbErrors'
import { toMinutes, WEEK_ORDER, WEEKDAYS } from '@/lib/time'
import type { BusinessHours as Hours } from '@/types/database'

interface Row {
  id: string | null
  weekday: number
  is_open: boolean
  start: string
  end: string
}

const toRow = (weekday: number, h?: Hours): Row => ({
  id: h?.id ?? null,
  weekday,
  is_open: Boolean(h?.is_open),
  start: h?.start_time?.slice(0, 5) ?? '09:00',
  end: h?.end_time?.slice(0, 5) ?? '17:00',
})

export default function BusinessHours() {
  const notify = useToast()
  const [saved, setSaved] = useState<Row[]>([])
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<number, string>>({})

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('business_hours').select('*').order('weekday', { ascending: true })
    if (error) setError(readableError(error, 'We couldn’t load your opening hours.'))
    else {
      setError(null)
      const list = WEEK_ORDER.map((d) => toRow(d, (data as Hours[]).find((h) => h.weekday === d)))
      setSaved(list)
      setRows(list)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const set = (weekday: number, patch: Partial<Row>) => {
    setRows((list) => list.map((r) => (r.weekday === weekday ? { ...r, ...patch } : r)))
    setErrors((e) => {
      const next = { ...e }
      delete next[weekday]
      return next
    })
  }

  const dirty = JSON.stringify(rows) !== JSON.stringify(saved)

  const save = async () => {
    const errs: Record<number, string> = {}
    for (const r of rows) {
      if (r.is_open && !(toMinutes(r.end) > toMinutes(r.start))) errs[r.weekday] = 'Closing time must be after opening time.'
    }
    setErrors(errs)
    const first = rows.find((r) => errs[r.weekday])
    if (first) {
      document.getElementById(`bh-end-${first.weekday}`)?.focus()
      return
    }
    setSaving(true)
    for (const r of rows) {
      const before = saved.find((s) => s.weekday === r.weekday)
      if (JSON.stringify(before) === JSON.stringify(r)) continue
      const payload = {
        weekday: r.weekday,
        is_open: r.is_open,
        start_time: r.is_open ? `${r.start}:00` : null,
        end_time: r.is_open ? `${r.end}:00` : null,
      }
      const res = r.id
        ? await supabase.from('business_hours').update(payload).eq('id', r.id)
        : await supabase.from('business_hours').insert(payload)
      if (res.error) {
        setSaving(false)
        notify('error', `${WEEKDAYS[r.weekday]}: ${readableError(res.error)}`)
        return void load()
      }
    }
    setSaving(false)
    notify('success', 'Opening hours saved. The booking page uses them right away.')
    void load()
  }

  return (
    <>
      <PageHeader
        title="Business hours"
        description="Patients can only request times inside these hours. Times are on your clinic’s clock."
        actions={
          <>
            <button type="button" className="btn-secondary" disabled={!dirty || saving} onClick={() => setRows(saved)}>
              Undo changes
            </button>
            <button type="button" className="btn-primary" disabled={!dirty || saving} onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save hours'}
            </button>
          </>
        }
      />
      {loading ? (
        <LoadingRows rows={7} label="Loading opening hours…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <ul className="panel divide-y divide-line">
          {rows.map((r) => {
            const day = WEEKDAYS[r.weekday]
            return (
              <li key={r.weekday} className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[180px_1fr] sm:items-center sm:p-5">
                <div className="flex items-center justify-between gap-3 sm:justify-start">
                  <span className="font-display text-[17px] font-medium" id={`bh-day-${r.weekday}`}>
                    {day}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={r.is_open}
                    aria-label={`Open on ${day}`}
                    onClick={() => set(r.weekday, { is_open: !r.is_open })}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-full px-1"
                  >
                    <span className={`relative h-7 w-12 rounded-full transition-colors ${r.is_open ? 'bg-clinic' : 'bg-[#B9CCDA]'}`} aria-hidden="true">
                      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${r.is_open ? 'left-6' : 'left-1'}`} />
                    </span>
                    <span className="w-14 text-left text-[14px] text-ink-muted" aria-hidden="true">
                      {r.is_open ? 'Open' : 'Closed'}
                    </span>
                  </button>
                </div>
                {r.is_open ? (
                  <div>
                    <div className="flex flex-wrap items-end gap-3">
                      <div>
                        <label htmlFor={`bh-start-${r.weekday}`} className="mb-1 block text-[14px] text-ink-muted">
                          Opens <span className="sr-only">on {day}</span>
                        </label>
                        <input
                          id={`bh-start-${r.weekday}`}
                          type="time"
                          step={900}
                          className="input tnum w-[150px]"
                          value={r.start}
                          onChange={(e) => set(r.weekday, { start: e.target.value })}
                        />
                      </div>
                      <div>
                        <label htmlFor={`bh-end-${r.weekday}`} className="mb-1 block text-[14px] text-ink-muted">
                          Closes <span className="sr-only">on {day}</span>
                        </label>
                        <input
                          id={`bh-end-${r.weekday}`}
                          type="time"
                          step={900}
                          className="input tnum w-[150px]"
                          value={r.end}
                          aria-invalid={Boolean(errors[r.weekday])}
                          aria-describedby={errors[r.weekday] ? `bh-err-${r.weekday}` : undefined}
                          onChange={(e) => set(r.weekday, { end: e.target.value })}
                        />
                      </div>
                    </div>
                    {errors[r.weekday] && (
                      <p id={`bh-err-${r.weekday}`} className="field-error">
                        {errors[r.weekday]}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[15px] text-ink-muted">Closed — no online requests on {day}s.</p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
