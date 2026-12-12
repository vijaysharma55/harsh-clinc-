/** The clinic's mark: a calm arc over a point — abstract, no cartoon teeth. Decorative. */
export function BrandMark({ className = 'h-9 w-9', onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="18" fill={onDark ? '#F8FBFD' : '#1B5E8C'} />
      <path
        d="M19 39c0-9.4 5.8-16.5 13-16.5S45 29.6 45 39"
        fill="none"
        stroke={onDark ? '#1B5E8C' : '#7FD1B9'}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="42.5" r="4.2" fill={onDark ? '#1E6B55' : '#F8FBFD'} />
    </svg>
  )
}
