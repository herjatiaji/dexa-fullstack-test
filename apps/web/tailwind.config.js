/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: {
        'phone-land': {
          raw: '(orientation: landscape) and (max-height: 540px) and (max-width: 1023px)',
        },
      },
      colors: {
        brand: {
          50: '#eff6fc',
          100: '#dbeafa',
          200: '#bed9f5',
          500: '#1d6fb8',
          600: '#145a99',
          700: '#0f4c81',
          800: '#0c3d68',
          900: '#0a3052',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
