import { useMemo } from 'react'
import { CalendarCheck } from 'lucide-react'
import { useClinic } from '@/hooks/useClinic'
import { useBookingIntent } from '@/hooks/useBookingIntent'
import { businessNow, businessToday, dateKey } from '@/lib/businessTime'
import { openDays, slotsForDay } from '@/lib/availability'
import { formatClock, formatDateKey, minutesOf } from '@/lib/time'

/**
 * The real next free time for the first routine service, worked out from the same
 * busy times and rules as the booking form. Shown only when it is known — never a guess.
 */
export function NextAvailable() {
  const { setup, services, hours, blocked, busy, settings, timeZone } = useClinic()
  const { requestBooking } = useBookingIntent()
  const service = services[0]

  const next = useMemo(() => {
    if (setup !== 'ready' || !timeZone || !service || busy.status !== 'ready') return null
    const now = businessNow(timeZone)
    for (const day of openDays(hours, blocked, businessToday(timeZone), 30)) {
      const key = dateKey(day)
      if (key > busy.to) break
      const slots = slotsForDay({ day, service, hours, blocked, busy: busy.slots, settings, now })
      if (slots.length) return { key, start: slots[0].start }
    }
    return null
  }, [setup, timeZone, service, busy, hours, blocked, settings])

  if (setup === 'loading' || (setup === 'ready' && busy.status !== 'ready' && busy.status !== 'error')) {
    return (
      <div className="w-full rounded-2xl bg-white p-5 shadow-lift sm:w-[320px]" aria-hidden="true">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton mt-3 h-6 w-56" />
        <div className="skeleton mt-4 h-11 w-full rounded-full" />
      </div>
    )
  }
  if (!next || !service) return null

  return (
    <div className="w-full rounded-2xl bg-white p-5 shadow-lift sm:w-[320px]">
      <p className="flex items-center gap-2 text-[14px] text-ink-muted">
        <CalendarCheck size={16} aria-hidden="true" className="text-mint-ink" />
        Next free time · {service.name}
      </p>
      <p className="tnum mt-1.5 font-display text-[21px] font-medium text-ink">
        {formatDateKey(next.key, 'short')} · {formatClock(next.start)}
      </p>
      <button
        type="button"
        className="btn-primary mt-4 w-full"
        onClick={() => requestBooking({ serviceId: service.id, date: next.key, startMinutes: minutesOf(next.start) })}
      >
        Request this time
      </button>
    </div>
  )
}
