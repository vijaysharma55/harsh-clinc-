import type { BlockedDate, BookedSlot, BusinessHours, ClinicSettings, Service } from '@/types/database'
import { dateKey } from './businessTime'
import { atMinutes, formatClock, toMinutes } from './time'

/** One bookable start time, on the clinic's wall clock. */
export interface Slot {
  start: Date
  end: Date
  label: string
}

export function hoursFor(day: Date, hours: BusinessHours[]): BusinessHours | null {
  const h = hours.find((x) => x.weekday === day.getDay())
  if (!h || !h.is_open || !h.start_time || !h.end_time) return null
  return toMinutes(h.end_time) > toMinutes(h.start_time) ? h : null
}

export function isBlocked(day: Date, blocked: BlockedDate[]): boolean {
  const key = dateKey(day)
  return blocked.some((b) => b.blocked_date === key)
}

/**
 * Free start times for one service on one day. Uses the same rules the database
 * enforces: opening hours, blocked dates, the booking notice (on the clinic's
 * clock) and no overlap with a pending or confirmed booking:
 *   new_start < existing_end AND new_end > existing_start
 */
export function slotsForDay(args: {
  day: Date
  service: Pick<Service, 'duration_minutes'>
  hours: BusinessHours[]
  blocked: BlockedDate[]
  busy: BookedSlot[]
  settings: Pick<ClinicSettings, 'slot_interval_minutes' | 'booking_notice_hours'> | null
  /** "Now" on the clinic's clock (businessNow). */
  now: Date
}): Slot[] {
  const { day, service, hours, blocked, busy, settings, now } = args
  const open = hoursFor(day, hours)
  if (!open || isBlocked(day, blocked)) return []
  const duration = Number(service.duration_minutes)
  if (!Number.isFinite(duration) || duration <= 0) return []
  const step = Math.max(5, Number(settings?.slot_interval_minutes) || 30)
  const noticeMs = Math.max(0, Number(settings?.booking_notice_hours) || 0) * 3_600_000
  const earliest = new Date(now.getTime() + noticeMs)
  const key = dateKey(day)
  const taken = busy
    .filter((b) => b.appointment_date === key)
    .map((b) => [toMinutes(b.start_time), toMinutes(b.end_time)] as const)

  const first = toMinutes(open.start_time)
  const last = toMinutes(open.end_time)
  const slots: Slot[] = []
  for (let m = first; m + duration <= last; m += step) {
    const start = atMinutes(day, m)
    if (start < earliest) continue
    const endM = m + duration
    if (taken.some(([s, e]) => m < e && endM > s)) continue
    slots.push({ start, end: atMinutes(day, endM), label: formatClock(start) })
  }
  return slots
}

/** The next `count` days the clinic is open and not blocked, starting at `from` (clinic midnight). */
export function openDays(hours: BusinessHours[], blocked: BlockedDate[], from: Date, count: number): Date[] {
  const out: Date[] = []
  for (let i = 0; out.length < count && i < count * 3 + 14; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)
    if (hoursFor(d, hours) && !isBlocked(d, blocked)) out.push(d)
  }
  return out
}
