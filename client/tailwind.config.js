/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071528',
          900: '#0B1F3A',
          800: '#132E54',
          700: '#1E3F6F',
          600: '#2A538C',
          100: '#E5ECF5',
          50: '#F2F5FA',
        },
        gold: {
          700: '#8F6D22',
          600: '#A68232',
          500: '#C8A24D',
          400: '#DFBF72',
          200: '#F2E3B8',
          100: '#FAF3DF',
          50: '#FDFBF4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 2px 14px rgba(11, 31, 58, 0.06)',
        elevated: '0 12px 32px rgba(11, 31, 58, 0.12)',
        gold: '0 4px 18px rgba(200, 162, 77, 0.28)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.45s ease-out both',
        'fade-in': 'fadeIn 0.3s ease-out both',
      },
    },
  },
  plugins: [],
};
