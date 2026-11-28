/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        carbon: {
          base: '#0B0C0E',
          panel: '#121418',
          card: '#171A20',
          elevated: '#1E222A',
          border: '#262B35'
        },
        gold: {
          accent: '#F59E0B',
          soft: '#FBBF24'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
};
