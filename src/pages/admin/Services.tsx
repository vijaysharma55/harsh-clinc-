import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { PageHeader } from '@/components/admin/AdminLayout'
import { EmptyState, ErrorState, LoadingRows } from '@/components/admin/States'
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { supabase } from '@/lib/supabase'
import { readableError } from '@/lib/dbErrors'
import { formatDuration, formatPrice } from '@/lib/time'
import type { Service } from '@/types/database'

interface Draft {
  id: string | null
  name: string
  description: string
  duration_minutes: string
  price: string
  is_active: boolean
}

const NEW: Draft = { id: null, name: '', description: '', duration_minutes: '30', price: '', is_active: true }

export default function Services() {
  const notify = useToast()
  const [rows, setRows] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [toggle, setToggle] = useState<Service | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('services').select('*').order('created_at', { ascending: true }).order('name', { ascending: true })
    if (error) setError(readableError(error, 'We couldn’t load services.'))
    else {
      setError(null)
      setRows((data ?? []) as Service[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const setActive = async (s: Service, active: boolean) => {
    setBusy(true)
    const { error } = await supabase.from('services').update({ is_active: active }).eq('id', s.id)
    setBusy(false)
    if (error) return notify('error', readableError(error))
    setRows((list) => list.map((r) => (r.id === s.id ? { ...r, is_active: active } : r)))
    notify('success', active ? `${s.name} is bookable again.` : `${s.name} is hidden from the booking page.`)
    setToggle(null)
  }

  return (
    <>
      <PageHeader
        title="Services"
        description="Active services appear on your website and in the booking form. Deactivate a service to hide it — past appointments keep it."
        actions={
          <button type="button" className="btn-primary" onClick={() => setDraft({ ...NEW })}>
            <Plus size={17} aria-hidden="true" /> Add service
          </button>
        }
      />

      {loading ? (
        <LoadingRows label="Loading services…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No services yet."
          body="Add your first service so patients can book it."
          action={
            <button type="button" className="btn-primary" onClick={() => setDraft({ ...NEW })}>
              <Plus size={17} aria-hidden="true" /> Add service
            </button>
          }
        />
      ) : (
        <ul className="panel divide-y divide-line">
          {rows.map((s) => (
            <li key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`font-display text-[17px] font-medium ${s.is_active ? 'text-ink' : 'text-ink-muted'}`}>{s.name}</p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                      s.is_active ? 'bg-mint-soft text-mint-ink' : 'bg-[#EEF1F4] text-ink-muted'
                    }`}
                  >
                    {s.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {s.description && <p className="mt-1 line-clamp-2 text-[15px] text-ink-muted">{s.description}</p>}
                <p className="tnum mt-1.5 text-[15px] text-ink">
                  {formatDuration(s.duration_minutes)} · {formatPrice(s.price) ?? 'No price shown'}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className="btn-secondary min-h-[40px] px-4 text-[14px]"
                  onClick={() =>
                    setDraft({
                      id: s.id,
                      name: s.name,
                      description: s.description ?? '',
                      duration_minutes: String(s.duration_minutes),
                      price: s.price === null ? '' : String(s.price),
                      is_active: s.is_active,
                    })
                  }
                >
                  <Pencil size={15} aria-hidden="true" /> Edit<span className="sr-only"> {s.name}</span>
                </button>
                {s.is_active ? (
                  <button type="button" className="btn-quiet min-h-[40px] text-[14px] text-danger hover:bg-danger-soft" onClick={() => setToggle(s)}>
                    Deactivate<span className="sr-only"> {s.name}</span>
                  </button>
                ) : (
                  <button type="button" className="btn-quiet min-h-[40px] text-[14px]" disabled={busy} onClick={() => void setActive(s, true)}>
                    Activate<span className="sr-only"> {s.name}</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toggle)}
        title={`Deactivate ${toggle?.name ?? 'this service'}?`}
        description="It disappears from your website and booking form. Existing appointments keep it, and you can activate it again at any time."
        confirmLabel="Deactivate"
        busy={busy}
        onClose={() => setToggle(null)}
        onConfirm={() => toggle && void setActive(toggle, false)}
      />

      <ServiceEditor
        draft={draft}
        onClose={() => setDraft(null)}
        onSaved={(row, isNew) => {
          setRows((list) => (isNew ? [...list, row] : list.map((r) => (r.id === row.id ? row : r))))
          setDraft(null)
        }}
      />
    </>
  )
}

function ServiceEditor({
  draft,
  onClose,
  onSaved,
}: {
  draft: Draft | null
  onClose: () => void
  onSaved: (row: Service, isNew: boolean) => void
}) {
  const notify = useToast()
  const [d, setD] = useState<Draft>(NEW)
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (draft) {
      setD(draft)
      setErrors({})
      setFormError(null)
    }
  }, [draft])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    const duration = Number(d.duration_minutes)
    const price = d.price.trim() === '' ? null : Number(d.price)
    if (!d.name.trim()) errs.name = 'Give the service a name.'
    if (!Number.isInteger(duration) || duration <= 0 || duration > 600) errs.duration_minutes = 'Enter a length in whole minutes, for example 30.'
    if (price !== null && (!Number.isFinite(price) || price < 0)) errs.price = 'Enter a price of 0 or more, or leave it empty.'
    setErrors(errs)
    const first = (['name', 'duration_minutes', 'price'] as const).find((k) => errs[k])
    if (first) {
      document.getElementById(`sv-${first}`)?.focus()
      return
    }
    setSaving(true)
    setFormError(null)
    const payload = {
      name: d.name.trim(),
      description: d.description.trim() || null,
      duration_minutes: duration,
      price,
      is_active: d.is_active,
    }
    const res = d.id
      ? await supabase.from('services').update(payload).eq('id', d.id).select().single()
      : await supabase.from('services').insert(payload).select().single()
    setSaving(false)
    if (res.error || !res.data) {
      setFormError(readableError(res.error))
      return
    }
    notify('success', d.id ? 'Service saved.' : 'Service added.')
    onSaved(res.data as Service, !d.id)
  }

  const field = (k: keyof Draft) => ({
    id: `sv-${k}`,
    'aria-invalid': Boolean(errors[k]),
    'aria-describedby': errors[k] ? `sv-${k}-error` : undefined,
  })
  const err = (k: keyof Draft) =>
    errors[k] ? (
      <p id={`sv-${k}-error`} className="field-error">
        {errors[k]}
      </p>
    ) : null

  return (
    <Dialog
      open={Boolean(draft)}
      onClose={onClose}
      variant="drawer"
      title={d.id ? 'Edit service' : 'Add a service'}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="service-form" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : d.id ? 'Save service' : 'Add service'}
          </button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate className="space-y-5">
        {formError && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-[15px] font-bold text-danger">
            {formError}
          </p>
        )}
        <div>
          <label htmlFor="sv-name" className="field-label">
            Name
          </label>
          <input {...field('name')} className="input" value={d.name} maxLength={120} onChange={(e) => setD({ ...d, name: e.target.value })} />
          {err('name')}
        </div>
        <div>
          <label htmlFor="sv-description" className="field-label">
            Description
          </label>
          <textarea
            {...field('description')}
            rows={3}
            className="input resize-y"
            value={d.description}
            maxLength={400}
            onChange={(e) => setD({ ...d, description: e.target.value })}
          />
          <p className="field-hint">One or two plain sentences. Avoid promises about results.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="sv-duration_minutes" className="field-label">
              Length (minutes)
            </label>
            <input
              {...field('duration_minutes')}
              type="number"
              inputMode="numeric"
              min={5}
              step={5}
              className="input tnum"
              value={d.duration_minutes}
              onChange={(e) => setD({ ...d, duration_minutes: e.target.value })}
            />
            {err('duration_minutes')}
          </div>
          <div>
            <label htmlFor="sv-price" className="field-label">
              Price
            </label>
            <input
              {...field('price')}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              className="input tnum"
              value={d.price}
              onChange={(e) => setD({ ...d, price: e.target.value })}
            />
            {err('price')}
          </div>
        </div>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 rounded border-[#B9CCDA] accent-[#1B5E8C]"
            checked={d.is_active}
            onChange={(e) => setD({ ...d, is_active: e.target.checked })}
          />
          <span className="text-[15px] font-bold">Active — patients can book it online</span>
        </label>
      </form>
    </Dialog>
  )
}
