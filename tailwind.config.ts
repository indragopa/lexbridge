import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f4f6fa',
          100: '#e7ebf3',
          200: '#cbd4e4',
          300: '#a4b3cd',
          400: '#7c8eb0',
          500: '#5d7095',
          600: '#47597c',
          700: '#394866',
          800: '#2c3852',
          900: '#202a3f',
          950: '#131a29',
        },
        gold: {
          50: '#faf6ec',
          100: '#f3e9d0',
          200: '#e7d3a2',
          300: '#d9bc76',
          400: '#c9a552',
          500: '#b8903f',
          600: '#9c7734',
          700: '#7d5d2c',
          800: '#654b28',
          900: '#513d24',
        },
        paper: '#faf8f3',
        ink: '#1c2430',
        mist: '#f2f0ea',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'Cambria', 'serif'],
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(19, 26, 41, 0.06), 0 8px 24px rgba(19, 26, 41, 0.06)',
        lift: '0 2px 4px rgba(19, 26, 41, 0.08), 0 16px 40px rgba(19, 26, 41, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
