import { ArrowRight, Check, Phone } from 'lucide-react'
import { useClinic, useClinicIdentity } from '@/hooks/useClinic'
import { useBookingIntent } from '@/hooks/useBookingIntent'
import { images } from '@/data/images'
import { telHref } from '@/lib/links'
import { NextAvailable } from './NextAvailable'

export function Hero() {
  const { setup } = useClinic()
  const { name, phone } = useClinicIdentity()
  const { requestBooking } = useBookingIntent()

  return (
    <section id="top" aria-labelledby="hero-title" className="relative scroll-mt-28 overflow-hidden">
      <div className="wrap grid grid-cols-1 items-center gap-10 pb-16 pt-8 sm:pt-12 lg:grid-cols-12 lg:gap-12 lg:pb-24 lg:pt-16">
        <div className="lg:col-span-6">
          <p className="eyebrow min-h-[20px]">{name || (setup === 'loading' ? '' : 'Dental clinic')}</p>
          <h1
            id="hero-title"
            className="mt-4 text-[40px] leading-[1.05] sm:text-[52px] lg:text-[60px] xl:text-[66px]"
          >
            Calm, clear dental care.
          </h1>
          <p className="mt-6 max-w-[34rem] text-[18px] leading-relaxed text-ink-muted sm:text-[19px]">
            Book a checkup, cleaning or consultation online. Choose a time that suits you — the clinic confirms
            every request before it is final.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button type="button" onClick={() => requestBooking({})} className="btn-primary h-[52px] whitespace-nowrap px-7 text-[16px]">
              Book your appointment
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            {phone && (
              <a href={telHref(phone)} className="btn-secondary h-[52px] whitespace-nowrap px-6 text-[16px]">
                <Phone size={17} aria-hidden="true" />
                <span>
                  Call <span className="tnum">{phone}</span>
                </span>
              </a>
            )}
          </div>
          <ul className="mt-8 flex flex-col gap-2 text-[15px] text-ink-muted sm:flex-row sm:flex-wrap sm:gap-x-6">
            {['No account needed', 'See real free times', 'Confirmed by the clinic'].map((t) => (
              <li key={t} className="flex items-center gap-2 whitespace-nowrap">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mint-soft text-mint-ink">
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative lg:col-span-6">
          <figure className="relative overflow-hidden rounded-[28px] bg-band">
            <img
              src={images.hero.src}
              srcSet={images.hero.srcSet}
              sizes="(min-width: 1280px) 680px, (min-width: 1024px) 50vw, 100vw"
              alt={images.hero.alt}
              width={1600}
              height={1200}
              fetchPriority="high"
              className="aspect-[4/3] w-full object-cover object-[60%_center] lg:aspect-[5/4]"
            />
          </figure>
          <div className="relative -mt-14 px-4 sm:absolute sm:bottom-6 sm:left-6 sm:mt-0 sm:px-0 lg:-left-10 lg:bottom-10">
            <NextAvailable />
          </div>
        </div>
      </div>
    </section>
  )
}
