import { ShieldCheck } from 'lucide-react'
import { images } from '@/data/images'

const STEPS = [
  {
    title: 'Request a time online',
    body: 'Pick a visit and a time that is actually free. It takes a couple of minutes, and there is no account to create.',
  },
  {
    title: 'We confirm with you',
    body: 'Your request stays pending until the clinic confirms it with you. Nothing is final until then.',
  },
  {
    title: 'Your visit',
    body: 'Arrive a few minutes early and bring any questions. Your health history is discussed in person, never through this website.',
  },
]

/** The "About" section: what happens after you book, told plainly. No invented credentials or numbers. */
export function YourVisit() {
  return (
    <section id="visit" aria-labelledby="visit-title" className="scroll-mt-28">
      <div className="wrap grid grid-cols-1 items-center gap-10 py-16 sm:py-20 lg:grid-cols-12 lg:gap-16 lg:py-24">
        <figure className="relative lg:col-span-6">
          <img
            src={images.room.src}
            srcSet={images.room.srcSet}
            sizes="(min-width: 1024px) 50vw, 100vw"
            alt={images.room.alt}
            width={1400}
            height={1050}
            loading="lazy"
            className="aspect-[4/3] w-full rounded-[28px] object-cover"
          />
        </figure>

        <div className="lg:col-span-6">
          <p className="eyebrow">Your visit</p>
          <h2 id="visit-title" className="mt-3 text-[32px] sm:text-[40px]">
            What happens after you book
          </h2>
          <ol className="mt-8 space-y-7">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[44px_1fr] gap-4">
                <span
                  className="tnum flex h-11 w-11 items-center justify-center rounded-full border border-clinic/25 font-display text-[16px] font-medium text-clinic"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-[19px]">{s.title}</h3>
                  <p className="mt-1.5 text-[16px] leading-relaxed text-ink-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-9 flex gap-3 rounded-2xl bg-mint-soft/70 px-5 py-4 text-[15px] leading-relaxed text-ink">
            <ShieldCheck size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-mint-ink" />
            <span>
              The booking form only asks for your name and how to reach you. Please don’t include medical details
              in your message.
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}
