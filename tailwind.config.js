/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ycce: {
          navy: '#0F2942',
          blue: '#1B4F8A',
          royal: '#2563EB',
          sky: '#0EA5E9',
          amber: '#D97706',
          gold: '#F59E0B',
          slate: '#F8FAFC',
          ice: '#EFF6FF',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(15, 41, 66, 0.08)',
        'glass-lg': '0 16px 48px -8px rgba(15, 41, 66, 0.14)',
        soft: '0 2px 12px rgba(15, 41, 66, 0.05)',
      },
      backgroundImage: {
        'mesh-light':
          'radial-gradient(at 0% 0%, rgba(37, 99, 235, 0.08) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(14, 165, 233, 0.10) 0px, transparent 50%), radial-gradient(at 50% 100%, rgba(217, 119, 6, 0.06) 0px, transparent 50%)',
      },
      animation: {
        'float-slow': 'float 7s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.85' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
