/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        graphite: {
          950: '#050507',
          900: '#0A0A0D',
          850: '#101014',
          800: '#17171C',
          700: '#24242B',
        },
        chalk: {
          50: '#FFFFFF',
          100: '#F2F2F5',
          200: '#D8D8DE',
          300: '#9A9AA3',
          400: '#6E6E77',
          500: '#4A4A52',
        },
        amber: {
          accent: '#C86D2D',
          glow: '#E07D38',
          bright: '#F29C50',
          subtle: 'rgba(224, 125, 56, 0.12)',
        }
      },
      fontFamily: {
        display: ['"Sora"', '"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        body: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
