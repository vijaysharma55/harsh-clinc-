import { Phone, RotateCw, Wrench } from 'lucide-react'
import type { SetupState } from '@/hooks/useClinic'
import { telHref } from '@/lib/links'

/**
 * What the booking section says when it cannot take requests. Patients get one plain
 * sentence; the site owner gets the exact next step.
 */
const COPY: Partial<Record<SetupState, { title: string; owner: string }>> = {
  'not-set-up': {
    title: 'Online booking isn’t set up yet.',
    owner: 'Run the Full Setup SQL from the guide in the Supabase SQL Editor.',
  },
  'bad-time-zone': {
    title: 'Online booking isn’t set up yet.',
    owner: 'Choose your business time zone in the dashboard Settings.',
  },
  'needs-update': {
    title: 'Online booking needs a database update.',
    owner:
      'This database was set up with an earlier version of the guide. Don’t run the Full Setup SQL again: it can’t update existing tables.',
  },
}

export function SetupNotice({ state, phone, onRetry }: { state: SetupState; phone: string; onRetry: () => void }) {
  const copy = COPY[state]
  if (!copy) {
    return (
      <div role="alert" className="panel mt-10 p-6 sm:p-8">
        <p className="text-[18px] font-bold text-ink">We couldn’t load the booking form.</p>
        <p className="mt-2 text-ink-muted">Please check your connection and try again.</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={onRetry} className="btn-primary">
            <RotateCw size={17} aria-hidden="true" /> Try again
          </button>
          {phone && (
            <a href={telHref(phone)} className="btn-secondary">
              <Phone size={17} aria-hidden="true" /> Call {phone}
            </a>
          )}
        </div>
      </div>
    )
  }
  return (
    <div role="status" className="panel mt-10 p-6 sm:p-8">
      <p className="text-[19px] font-bold text-ink">{copy.title}</p>
      {phone && (
        <p className="mt-2 text-ink-muted">
          To book now, please call{' '}
          <a href={telHref(phone)} className="tnum font-bold text-clinic hover:underline">
            {phone}
          </a>
          .
        </p>
      )}
      <div className="mt-6 flex gap-3 rounded-xl border border-warn/25 bg-warn-soft p-4 text-[15px] text-ink">
        <Wrench size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" />
        <p>
          <span className="font-bold">For the site owner: </span>
          {copy.owner}
        </p>
      </div>
    </div>
  )
}
