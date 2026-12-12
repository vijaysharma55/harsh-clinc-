// The booking flow decides "now" and "today" on the business's clock, never the
// visitor's. The database uses the same time zone and the same rules:
// settings.time_zone, or DEFAULT_TIME_ZONE only when there is no settings row.
export const DEFAULT_TIME_ZONE = 'America/New_York';

export function isValidTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== 'string' || !timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

/**
 * The time zone the booking flow must use, or null when the settings row exists but
 * its time_zone is missing (older SQL) or invalid — then booking shows a setup message.
 */
export function resolveTimeZone(settings: { time_zone?: string | null } | null | undefined): string | null {
  if (!settings) return DEFAULT_TIME_ZONE;
  return isValidTimeZone(settings.time_zone) ? settings.time_zone.trim() : null;
}

const formats = new Map<string, Intl.DateTimeFormat>();

/** The business's wall-clock time at `at`, as a plain local Date (compares with slot Dates). */
export function businessNow(timeZone: string, at: Date = new Date()): Date {
  let f = formats.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formats.set(timeZone, f);
  }
  const parts = f.formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
}

/** Midnight of the business's current day, as a plain local Date. */
export function businessToday(timeZone: string): Date {
  const now = businessNow(timeZone);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** YYYY-MM-DD of a plain local Date (never toISOString, which converts to UTC). */
export function dateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A YYYY-MM-DD calendar date as a plain local Date at midnight (never new Date('YYYY-MM-DD'), which is UTC). */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.slice(0, 10).split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** IANA time zones for the settings selector, always including the current value. */
export function timeZoneOptions(current?: string | null): string[] {
  let zones: string[];
  try {
    zones = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? [];
  } catch {
    zones = [];
  }
  const all = new Set([...zones, 'UTC', DEFAULT_TIME_ZONE, ...(current ? [current] : [])]);
  return [...all].sort((a, b) => a.localeCompare(b));
}
