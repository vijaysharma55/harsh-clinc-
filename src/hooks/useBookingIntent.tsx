import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react'

/** A request from elsewhere on the page ("Book" on a service, the hero's next-available time). */
export interface BookingIntent {
  serviceId?: string
  /** YYYY-MM-DD */
  date?: string
  /** Minutes past midnight on the clinic's clock. */
  startMinutes?: number
  /** Increments on every request so the same choice twice still applies. */
  nonce: number
}

interface IntentState {
  intent: BookingIntent | null
  requestBooking: (i: Omit<BookingIntent, 'nonce'>) => void
}

const Ctx = createContext<IntentState | undefined>(undefined)

export function BookingIntentProvider({ children }: { children: ReactNode }) {
  const [intent, setIntent] = useState<BookingIntent | null>(null)
  const requestBooking = useCallback((i: Omit<BookingIntent, 'nonce'>) => {
    setIntent((prev) => ({ ...i, nonce: (prev?.nonce ?? 0) + 1 }))
    const el = document.getElementById('book')
    if (el) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    }
  }, [])
  const value = useMemo(() => ({ intent, requestBooking }), [intent, requestBooking])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useBookingIntent() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useBookingIntent must be used inside BookingIntentProvider')
  return ctx
}
