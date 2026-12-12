/** A tel: link that works for numbers typed with spaces, dots or brackets. */
export function telHref(phone: string) {
  return `tel:${phone.replace(/[^0-9+]/g, '')}`
}

/** Directions to the clinic's own address (nothing else is linked). */
export function mapsHref(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
}
