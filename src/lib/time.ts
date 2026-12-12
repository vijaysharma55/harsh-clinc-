import { SITE } from '@/config'
import { parseDateKey } from './businessTime'

/** "09:30:00" → 570. */
export function toMinutes(time: string | null | undefined): number {
  if (!time) return NaN
  const [h, m] = time.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** 570 → "09:30:00" (the database's time format). */
export function toDbTime(minutes: number): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00`
}

/** A plain local Date for `day` at `minutes` past midnight (business wall clock). */
export function atMinutes(day: Date, minutes: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes)
}

export function minutesOf(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

const timeFmt = new Intl.DateTimeFormat(SITE.locale, { hour: 'numeric', minute: '2-digit' })

/** A real Date → "9:30 AM". */
export function formatClock(date: Date): string {
  return timeFmt.format(date)
}

/** A stored time "13:30:00" → "1:30 PM", exactly as stored (no time-zone conversion). */
export function formatDbTime(time: string | null | undefined): string {
  const m = toMinutes(time)
  if (Number.isNaN(m)) return '—'
  return formatClock(atMinutes(new Date(2000, 0, 1), m))
}

/** A stored calendar date "2026-12-02" → "Wednesday, December 2" (never via new Date('YYYY-MM-DD')). */
export function formatDateKey(key: string, style: 'long' | 'short' | 'withYear' = 'long'): string {
  const d = parseDateKey(key)
  const opts: Intl.DateTimeFormatOptions =
    style === 'short'
      ? { weekday: 'short', month: 'short', day: 'numeric' }
      : style === 'withYear'
        ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
        : { weekday: 'long', month: 'long', day: 'numeric' }
  return new Intl.DateTimeFormat(SITE.locale, opts).format(d)
}

export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '—'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

const priceFmt = new Intl.NumberFormat(SITE.locale, {
  style: 'currency',
  currency: SITE.currency,
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})

export function formatPrice(price: number | string | null | undefined): string | null {
  if (price === null || price === undefined || price === '') return null
  const n = Number(price)
  return Number.isFinite(n) ? priceFmt.format(n) : null
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Display order for hours tables: Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
