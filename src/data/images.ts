/**
 * Every photo on the site, in one place. Replace a file in public/images (or point
 * a value at another URL) to change it everywhere.
 *
 * All photos: Unsplash License (free for commercial use, no permission needed).
 * Credits are listed in README.md → "Photography".
 */
export const images = {
  hero: {
    src: '/images/hero-consultation-1600.webp',
    srcSet: '/images/hero-consultation-900.webp 900w, /images/hero-consultation-1600.webp 1600w',
    alt: 'A dentist chatting with a smiling patient who sits relaxed in a treatment chair',
  },
  room: {
    src: '/images/room-bright-1400.webp',
    srcSet: '/images/room-bright-800.webp 800w, /images/room-bright-1400.webp 1400w',
    alt: 'A bright, quiet treatment room with a dental chair, wooden floor and white cabinets',
  },
}

export interface ServiceImage {
  src: string
  alt: string
}

const SERVICE_IMAGES: Record<string, ServiceImage> = {
  checkup: { src: '/images/service-checkup.webp', alt: 'A dentist reviewing dental scans on a light panel' },
  cleaning: { src: '/images/service-cleaning.webp', alt: 'A modern, sunlit treatment room' },
  whitening: { src: '/images/service-whitening.webp', alt: 'A woman in glasses smiling naturally' },
  filling: { src: '/images/service-filling.webp', alt: 'A treatment room with a blue dental chair' },
  emergency: { src: '/images/service-emergency.webp', alt: 'A white dental chair beside a bright window' },
  cosmetic: { src: '/images/service-cosmetic.webp', alt: 'A dentist explaining treatment options on a model' },
}

const KEYWORDS: Array<[RegExp, keyof typeof SERVICE_IMAGES]> = [
  [/emergenc|urgent|pain/i, 'emergency'],
  [/whiten|bleach|bright/i, 'whitening'],
  [/cosmetic|veneer|smile|aligner|invisalign|implant|crown/i, 'cosmetic'],
  [/fill|restor|cavity|root|extract/i, 'filling'],
  [/clean|hygien|polish|scale/i, 'cleaning'],
  [/check|exam|x-?ray|consult/i, 'checkup'],
]

/** A photo for any service the owner adds, matched by its name. */
export function imageForService(name: string): ServiceImage {
  const hit = KEYWORDS.find(([re]) => re.test(name))
  return SERVICE_IMAGES[hit ? hit[1] : 'checkup']
}
