import { FormEvent, useEffect, useMemo, useState } from 'react'
import { PageHeader } from '@/components/admin/AdminLayout'
import { LoadingRows } from '@/components/admin/States'
import { useAdminClinic } from '@/hooks/useAdminClinic'
import { supabase } from '@/lib/supabase'
import { readableError } from '@/lib/dbErrors'
import { DEFAULT_TIME_ZONE, isValidTimeZone, timeZoneOptions } from '@/lib/businessTime'
import type { ClinicSettings } from '@/types/database'

interface Form {
  clinic_name: string
  clinic_email: string
  clinic_phone: string
  clinic_address: string
  slot_interval_minutes: string
  booking_notice_hours: string
  time_zone: string
}

const INTERVALS = [10, 15, 20, 30, 45, 60]

const fromRow = (s: ClinicSettings | null): Form => ({
  clinic_name: s?.clinic_name ?? '',
  clinic_email: s?.clinic_email ?? '',
  clinic_phone: s?.clinic_phone ?? '',
  clinic_address: s?.clinic_address ?? '',
  slot_interval_minutes: String(s?.slot_interval_minutes ?? 30),
  booking_notice_hours: String(s?.booking_notice_hours ?? 2),
  time_zone: s?.time_zone?.trim() || DEFAULT_TIME_ZONE,
})

export default function Settings() {
  const { settings, loaded, setSettings } = useAdminClinic()
  const [form, setForm] = useState<Form>(fromRow(null))
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [zoneFilter, setZoneFilter] = useState('')

  useEffect(() => {
    if (loaded) setForm(fromRow(settings))
  }, [loaded, settings])

  const zones = useMemo(() => timeZoneOptions(form.time_zone), [form.time_zone])
  const filtered = useMemo(() => {
    const q = zoneFilter.trim().toLowerCase().replace(/\s+/g, '_')
    const list = q ? zones.filter((z) => z.toLowerCase().includes(q)) : zones
    return list.includes(form.time_zone) ? list : [form.time_zone, ...list]
  }, [zones, zoneFilter, form.time_zone])

  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((x) => ({ ...x, [k]: undefined }))
    setStatus(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    const notice = Number(form.booking_notice_hours)
    if (!form.clinic_name.trim()) errs.clinic_name = 'Enter the clinic’s name.'
    if (form.clinic_email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.clinic_email.trim())) errs.clinic_email = 'Enter a valid email address, or leave it empty.'
    if (!Number.isInteger(notice) || notice < 0 || notice > 336) errs.booking_notice_hours = 'Enter whole hours from 0 to 336 (two weeks).'
    if (!isValidTimeZone(form.time_zone)) errs.time_zone = 'Choose a time zone from the list.'
    setErrors(errs)
    const first = (['clinic_name', 'clinic_email', 'booking_notice_hours', 'time_zone'] as const).find((k) => errs[k])
    if (first) {
      document.getElementById(`st-${first}`)?.focus()
      return
    }
    setSaving(true)
    setStatus(null)
    const payload = {
      clinic_name: form.clinic_name.trim(),
      clinic_email: form.clinic_email.trim() || null,
      clinic_phone: form.clinic_phone.trim() || null,
      clinic_address: form.clinic_address.trim() || null,
      slot_interval_minutes: Number(form.slot_interval_minutes),
      booking_notice_hours: notice,
      time_zone: form.time_zone,
    }
    const res = settings
      ? await supabase.from('clinic_settings').update(payload).eq('id', settings.id).select().single()
      : await supabase.from('clinic_settings').insert(payload).select().single()
    setSaving(false)
    if (res.error || !res.data) {
      setStatus({ kind: 'error', text: readableError(res.error) })
      return
    }
    setSettings(res.data as ClinicSettings)
    setStatus({ kind: 'ok', text: 'Saved. Your website shows the new details right away.' })
  }

  if (!loaded) return <LoadingRows rows={4} label="Loading settings…" />

  const input = (k: keyof Form, label: string, props: Record<string, unknown> = {}, hint?: string) => (
    <div>
      <label htmlFor={`st-${k}`} className="field-label">
        {label}
      </label>
      <input
        id={`st-${k}`}
        className="input"
        value={form[k]}
        onChange={set(k)}
        aria-invalid={Boolean(errors[k])}
        aria-describedby={[hint ? `st-${k}-hint` : '', errors[k] ? `st-${k}-error` : ''].filter(Boolean).join(' ') || undefined}
        {...props}
      />
      {hint && (
        <p id={`st-${k}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {errors[k] && (
        <p id={`st-${k}-error`} className="field-error">
          {errors[k]}
        </p>
      )}
    </div>
  )

  return (
    <>
      <PageHeader title="Clinic settings" description="Your clinic’s details on the website, and the rules for online requests." />
      <form onSubmit={submit} noValidate className="space-y-6">
        <section aria-labelledby="st-contact" className="panel p-5 sm:p-6">
          <h2 id="st-contact" className="text-[19px]">
            Clinic details
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {input('clinic_name', 'Clinic name', { maxLength: 120, autoComplete: 'organization' })}
            {input('clinic_phone', 'Phone', { type: 'tel', maxLength: 40, className: 'input tnum' })}
            {input('clinic_email', 'Email', { type: 'email', maxLength: 254 })}
            {input('clinic_address', 'Address', { maxLength: 200 }, 'Shown in full, with a “Get directions” link.')}
          </div>
        </section>

        <section aria-labelledby="st-booking" className="panel p-5 sm:p-6">
          <h2 id="st-booking" className="text-[19px]">
            Online booking
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="st-slot_interval_minutes" className="field-label">
                Start times every
              </label>
              <select id="st-slot_interval_minutes" className="input" value={form.slot_interval_minutes} onChange={set('slot_interval_minutes')}>
                {[...new Set([...INTERVALS, Number(form.slot_interval_minutes)])]
                  .sort((a, b) => a - b)
                  .map((m) => (
                    <option key={m} value={m}>
                      {m} minutes
                    </option>
                  ))}
              </select>
            </div>
            {input(
              'booking_notice_hours',
              'Minimum notice (hours)',
              { type: 'number', inputMode: 'numeric', min: 0, max: 336, className: 'input tnum' },
              'How far ahead a patient must request. For example 2 means no times in the next two hours.'
            )}
          </div>

          <fieldset className="mt-6">
            <legend className="field-label">Time zone</legend>
            <p id="st-time_zone-hint" className="field-hint !mt-0 mb-3">
              Opening hours, “today” and the minimum notice all use this clock. Currently:{' '}
              <span className="font-bold text-ink">{form.time_zone}</span>
            </p>
            {form.time_zone === DEFAULT_TIME_ZONE && (
              <p className="mb-3 rounded-xl border border-warn/30 bg-warn-soft px-3.5 py-2.5 text-[14px] text-ink">
                This is the sample default. Check that it is your clinic’s time zone.
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="st-zone-search" className="mb-1 block text-[14px] text-ink-muted">
                  Search time zones
                </label>
                <input
                  id="st-zone-search"
                  type="search"
                  className="input"
                  placeholder="City or region, e.g. London"
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="st-time_zone" className="mb-1 block text-[14px] text-ink-muted">
                  Time zone ({filtered.length} shown)
                </label>
                <select
                  id="st-time_zone"
                  className="input"
                  value={form.time_zone}
                  onChange={set('time_zone')}
                  aria-invalid={Boolean(errors.time_zone)}
                  aria-describedby={`st-time_zone-hint${errors.time_zone ? ' st-time_zone-error' : ''}`}
                >
                  {filtered.map((z) => (
                    <option key={z} value={z}>
                      {z.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {errors.time_zone && (
              <p id="st-time_zone-error" className="field-error">
                {errors.time_zone}
              </p>
            )}
          </fieldset>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" className="btn-primary h-[50px] px-8" disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </button>
          <div className="min-h-[24px]">
            {status?.kind === 'ok' && (
              <p role="status" className="font-bold text-mint-ink">
                {status.text}
              </p>
            )}
            {status?.kind === 'error' && (
              <p role="alert" className="font-bold text-danger">
                {status.text}
              </p>
            )}
          </div>
        </div>
      </form>
    </>
  )
}
