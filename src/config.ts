/**
 * Site-wide display settings that are not stored in the database.
 * Everything about the clinic itself (name, contact details, services, prices,
 * hours) comes from Supabase and is edited in the dashboard.
 */
export const SITE = {
  /** Used to format prices and dates. */
  locale: 'en-US',
  /** ISO currency code for service prices. */
  currency: 'USD',
  /** Shown while the clinic settings load, and if none exist yet. */
  fallbackName: 'Dental Clinic',
  /** How many open days the booking calendar offers. */
  bookableDays: 21,
}
