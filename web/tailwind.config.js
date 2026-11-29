/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#2453E0', 600: '#1D44BD', 50: '#EEF2FE', 100: '#E0E8FD' },
        ink: { DEFAULT: '#101828', 700: '#344054', 500: '#667085', 300: '#D0D5DD', 200: '#E4E7EC', 100: '#F2F4F7', 50: '#F8F9FB' },
        deal: '#E5484D',
        ok: { DEFAULT: '#12804A', 50: '#E6F4EC' },
        warn: { DEFAULT: '#8A5300', 50: '#FCF0D8' },
        rail: { DEFAULT: '#0F1B26', 2: '#1A2A38', ink: '#D7E0E6', mute: '#8497A6' },
        mint: '#4FB89A',
      },
      fontFamily: {
        sans: ['Manrope', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Manrope', 'system-ui', 'sans-serif'],
      },
      boxShadow: { card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)', pop: '0 12px 32px rgba(16,24,40,.16)' },
      // Slide only (no fade from invisible) so a screenshot mid-animation still shows the content
      keyframes: { up: { from: { transform: 'translateY(12px)' }, to: { transform: 'none' } } },
      animation: { up: 'up .2s ease-out' },
    },
  },
  plugins: [],
};
