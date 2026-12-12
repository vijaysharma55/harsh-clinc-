// The exact Booking V1 Dental Clinic schema (Full Setup SQL). Do not rename fields.

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export interface Service {
  id: string
  name: string
  description: string | null
  duration_minutes: number
  price: number | null
  is_active: boolean
  created_at: string
}

export interface Appointment {
  id: string
  full_name: string
  email: string
  phone: string
  service_id: string
  appointment_date: string // YYYY-MM-DD, a calendar date on the clinic's clock
  start_time: string // HH:MM:SS
  end_time: string // HH:MM:SS
  status: AppointmentStatus
  notes: string | null
  created_at: string
}

export interface AppointmentWithService extends Appointment {
  services: { name: string; duration_minutes: number } | null
}

export interface BusinessHours {
  id: string
  weekday: number // 0 = Sunday … 6 = Saturday
  is_open: boolean
  start_time: string | null
  end_time: string | null
}

export interface BlockedDate {
  id: string
  blocked_date: string
  reason: string | null
  created_at: string
}

export interface ClinicSettings {
  id: string
  clinic_name: string
  clinic_email: string | null
  clinic_phone: string | null
  clinic_address: string | null
  slot_interval_minutes: number
  booking_notice_hours: number
  time_zone: string | null
  created_at: string
}

/** One busy time from get_booked_slots: never a name, email or phone. */
export interface BookedSlot {
  appointment_date: string
  start_time: string
  end_time: string
}
