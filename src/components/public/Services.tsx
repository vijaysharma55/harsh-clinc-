import { ArrowRight } from 'lucide-react'
import { useClinic } from '@/hooks/useClinic'
import { useBookingIntent } from '@/hooks/useBookingIntent'
import { imageForService } from '@/data/images'
import { formatDuration, formatPrice } from '@/lib/time'

export function Services() {
  const { setup, services } = useClinic()
  const { requestBooking } = useBookingIntent()

  return (
    <section id="services" aria-labelledby="services-title" className="scroll-mt-28 border-t border-line bg-white">
      <div className="wrap py-16 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow">Services</p>
            <h2 id="services-title" className="mt-3 text-[32px] sm:text-[40px]">
              Visits and treatments
            </h2>
          </div>
          <p className="text-[17px] text-ink-muted lg:col-span-5">
            Every visit shows its length and price before you book. Not sure which one you need? Choose a checkup
            or a consultation and we’ll take it from there.
          </p>
        </div>

        {setup === 'loading' ? (
          <ul className="mt-12 grid grid-cols-1 gap-x-12 lg:grid-cols-2" aria-label="Loading services">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex gap-5 border-t border-line py-6">
                <div className="skeleton h-[76px] w-[76px] shrink-0 rounded-2xl" />
                <div className="flex-1 space-y-2.5 pt-1">
                  <div className="skeleton h-5 w-1/2" />
                  <div className="skeleton h-4 w-full" />
                  <div className="skeleton h-4 w-1/3" />
                </div>
              </li>
            ))}
          </ul>
        ) : setup !== 'ready' && !services.length ? (
          <p className="mt-12 rounded-2xl bg-band px-6 py-5 text-ink-muted">
            Our list of services will appear here soon. In the meantime, please call us to book.
          </p>
        ) : services.length === 0 ? (
          <p className="mt-12 rounded-2xl bg-band px-6 py-5 text-ink-muted">
            No services are open for online booking right now. Please call us and we’ll help you find a time.
          </p>
        ) : (
          <ol className="mt-12 grid grid-cols-1 gap-x-12 lg:grid-cols-2">
            {services.map((s, i) => {
              const img = imageForService(s.name)
              const price = formatPrice(s.price)
              return (
                <li key={s.id} className="group flex gap-4 border-t border-line py-6 sm:gap-5">
                  <img
                    src={img.src}
                    alt=""
                    width={152}
                    height={152}
                    loading="lazy"
                    className="h-[68px] w-[68px] shrink-0 rounded-2xl object-cover sm:h-[76px] sm:w-[76px]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-3">
                      <span className="tnum font-display text-[13px] text-mint-ink" aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-[19px] sm:text-[20px]">{s.name}</h3>
                    </div>
                    {s.description && <p className="mt-1.5 text-[16px] leading-relaxed text-ink-muted">{s.description}</p>}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <p className="tnum text-[15px] text-ink">
                        {formatDuration(s.duration_minutes)}
                        {price && (
                          <>
                            <span className="mx-2 text-line" aria-hidden="true">
                              |
                            </span>
                            <span className="font-bold">{price}</span>
                          </>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => requestBooking({ serviceId: s.id })}
                        className="btn-quiet -mr-3 min-h-[44px]"
                        aria-label={`Book ${s.name}`}
                      >
                        Book
                        <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </section>
  )
}
