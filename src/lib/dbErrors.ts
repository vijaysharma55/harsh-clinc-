/** The shape of a Supabase / PostgREST error that this site reads. */
export interface DbError {
  code?: string
  message?: string
}

/** A fresh Supabase project: the Full Setup SQL has not been run yet. */
export const isMissingTable = (e: DbError | null | undefined) => e?.code === 'PGRST205' || e?.code === '42P01'

/** An older database: set up before get_booked_slots existed. */
export const isMissingFunction = (e: DbError | null | undefined) => e?.code === 'PGRST202' || e?.code === '42883'

/** Another booking holds this time (the database's no-overlap rule). */
export const isOverlap = (e: DbError | null | undefined) => e?.code === '23P01'

/** The database writes its booking messages for customers; show them as they are. */
export function readableError(e: DbError | null | undefined, fallback = 'Something went wrong. Please try again.') {
  const msg = e?.message?.trim()
  if (!msg || /^(fetch|network|failed to fetch|load failed)/i.test(msg) || /^TypeError/.test(msg)) {
    return 'We couldn’t reach the booking system. Check your connection and try again.'
  }
  if (e?.code === '42501') return 'You don’t have permission to do that.'
  return msg || fallback
}
