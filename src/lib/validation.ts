/**
 * Patient details, checked in the browser with the same rules the database
 * trigger (private.check_appointment) applies — so mistakes show next to the
 * field instead of as a refused request.
 */
export interface PatientDetails {
  full_name: string
  email: string
  phone: string
  notes: string
}

export type DetailErrors = Partial<Record<keyof PatientDetails, string>>

export const NOTES_MAX = 1000

export function validateDetails(d: PatientDetails): DetailErrors {
  const e: DetailErrors = {}
  const name = d.full_name.trim()
  if (name.length < 2 || name.length > 100 || /[<>]|:\/\//.test(name)) e.full_name = 'Please enter your full name.'
  const email = d.email.trim()
  if (!email) e.email = 'Please enter your email address.'
  else if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) e.email = 'Please enter a valid email address, like name@example.com.'
  const phone = d.phone.trim()
  const digits = phone.replace(/[^0-9]/g, '').length
  if (!phone) e.phone = 'Please enter a phone number we can reach you on.'
  else if (!/^[0-9+(). -]+$/.test(phone) || digits < 7 || digits > 15) e.phone = 'Please enter a valid phone number (digits, spaces, + ( ) . - only).'
  if (d.notes.trim().length > NOTES_MAX) e.notes = `Please keep your message under ${NOTES_MAX} characters.`
  return e
}
