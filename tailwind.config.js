/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f9',
          100: '#dae4f0',
          200: '#b8cce0',
          300: '#8caaca',
          400: '#5f83b0',
          500: '#3f6a98',
          600: '#2f547d',
          700: '#284566',
          800: '#1f3a5c',
          900: '#15294a',
          950: '#0d1b33',
        },
        gold: {
          50: '#fdf9ec',
          100: '#faf0c8',
          200: '#f5e08c',
          300: '#efc94f',
          400: '#e9b62f',
          500: '#d99c1a',
          600: '#bd7c14',
          700: '#975b14',
          800: '#7c4917',
          900: '#6a3d17',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 8px -2px rgba(21, 41, 74, 0.08), 0 4px 16px -4px rgba(21, 41, 74, 0.06)',
        'card-hover': '0 4px 16px -2px rgba(21, 41, 74, 0.12), 0 8px 32px -4px rgba(21, 41, 74, 0.1)',
        glow: '0 0 20px rgba(233, 182, 47, 0.3)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideDown: { '0%': { opacity: '0', transform: 'translateY(-10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        scaleIn: { '0%': { opacity: '0', transform: 'scale(0.95)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        shimmer: { '0%': { backgroundPosition: '-1000px 0' }, '100%': { backgroundPosition: '1000px 0' } },
      },
    },
  },
  plugins: [],
};
