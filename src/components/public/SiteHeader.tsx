import { useEffect, useId, useState } from 'react'
import { Clock, Menu, Phone, X } from 'lucide-react'
import { useClinic, useClinicIdentity } from '@/hooks/useClinic'
import { todayStatus } from '@/lib/openStatus'
import { telHref } from '@/lib/links'
import { SITE } from '@/config'
import { BrandMark } from './BrandMark'

const LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#visit', label: 'Your visit' },
  { href: '#location', label: 'Hours & location' },
]

export function SiteHeader() {
  const { setup, hours, blocked, timeZone } = useClinic()
  const { name, phone } = useClinicIdentity()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuId = useId()
  const status = setup === 'ready' ? todayStatus(hours, blocked, timeZone) : null

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header
      className={`sticky top-0 z-30 bg-page/95 backdrop-blur transition-shadow ${scrolled ? 'shadow-[0_1px_0_#D6E3EC]' : ''}`}
    >
      {/* Today's hours and the phone number: the two things patients look for first. */}
      <div className="border-b border-line/70 bg-band">
        <div className="wrap flex min-h-[36px] items-center justify-between gap-4 text-[14px] text-ink-muted">
          <p className="flex min-w-0 items-center gap-2">
            <Clock size={15} aria-hidden="true" className="shrink-0 text-clinic" />
            <span className="tnum truncate">{status ?? ' '}</span>
          </p>
          {phone && (
            <a
              href={telHref(phone)}
              className="hidden shrink-0 items-center gap-1.5 font-bold text-ink hover:text-clinic sm:inline-flex"
            >
              <Phone size={14} aria-hidden="true" className="text-clinic" />
              <span className="tnum">{phone}</span>
            </a>
          )}
        </div>
      </div>

      <div className="wrap flex h-[68px] items-center justify-between gap-3">
        <a href="#top" className="flex min-w-0 items-center gap-3 rounded-lg">
          <BrandMark />
          <span className="truncate font-display text-[18px] font-medium tracking-tight sm:text-[19px]">
            {name || (setup === 'loading' ? '' : SITE.fallbackName)}
          </span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full px-3.5 py-2 text-[15px] text-ink-muted transition-colors hover:bg-band hover:text-ink"
            >
              {l.label}
            </a>
          ))}
          <a href="#book" className="btn-primary ml-3">
            Book your appointment
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-1 lg:hidden">
          {phone && (
            <a href={telHref(phone)} className="btn-quiet h-11 w-11 px-0 sm:hidden" aria-label={`Call ${phone}`}>
              <Phone size={19} aria-hidden="true" />
            </a>
          )}
          <a href="#book" className="btn-primary hidden px-4 sm:inline-flex">
            Book
          </a>
          <button
            type="button"
            className="btn-quiet h-11 w-11 px-0"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id={menuId} hidden={!open} className="border-t border-line bg-page lg:hidden">
        <nav aria-label="Mobile" className="wrap flex flex-col py-3">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex min-h-[48px] items-center rounded-xl px-2 font-display text-[17px] text-ink hover:bg-band"
            >
              {l.label}
            </a>
          ))}
          <a href="#book" onClick={() => setOpen(false)} className="btn-primary mt-3 w-full">
            Book your appointment
          </a>
        </nav>
      </div>
    </header>
  )
}
