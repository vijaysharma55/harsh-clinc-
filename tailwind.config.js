/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Art direction: cool white page, pale-blue bands, navy text, one clinic blue for action, mint for small highlights.
        page: '#F8FBFD',
        band: '#EAF3F8',
        ink: { DEFAULT: '#12263A', muted: '#4A5D70', soft: '#5B6D7F' },
        clinic: { DEFAULT: '#1B5E8C', dark: '#154A6F', deep: '#0F3A57', tint: '#E3EEF6' },
        mint: { DEFAULT: '#7FD1B9', soft: '#DDF3EC', ink: '#1E6B55' },
        line: '#D6E3EC',
        danger: { DEFAULT: '#A32727', soft: '#FBECEC' },
        warn: { DEFAULT: '#8A5300', soft: '#FFF4E0' },
      },
      fontFamily: {
        display: ['Lexend', 'system-ui', 'sans-serif'],
        sans: ['"Atkinson Hyperlegible"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(18,38,58,0.04), 0 8px 24px -12px rgba(18,38,58,0.12)',
        lift: '0 2px 4px rgba(18,38,58,0.06), 0 24px 48px -24px rgba(18,38,58,0.28)',
      },
      maxWidth: { site: '76rem' },
      keyframes: {
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        slidein: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
      },
      animation: {
        fade: 'fade 150ms ease-out',
        slidein: 'slidein 200ms ease-out',
      },
    },
  },
  plugins: [],
}
