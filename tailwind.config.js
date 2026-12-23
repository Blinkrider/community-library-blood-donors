/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm parchment surface -- the page itself reads like a manuscript leaf.
        paper: {
          DEFAULT: '#F3EAD8',
          dim: '#EADFC2',
        },
        // Deep teal-black ink, used for body text instead of flat black.
        ink: {
          DEFAULT: '#17302B',
          soft: '#415750',
        },
        // Primary brand color -- ledger-teal, used for links, nav, primary actions.
        teal: {
          DEFAULT: '#0E4F49',
          deep: '#0A3732',
          light: '#5C8C85',
        },
        // Brass/gold leaf accent -- reserved for one emphatic element per screen.
        gold: {
          DEFAULT: '#A9762A',
          light: '#CB9C4E',
        },
        // Oxblood -- overdue states, warnings, leather-binding accent.
        maroon: {
          DEFAULT: '#7A2E2E',
          light: '#9C4A42',
        },
        // Hairline rules against the paper background.
        line: '#D8C79E',
      },
      fontFamily: {
        // Each stack lets the browser pick the right script per glyph.
        display: ['Fraunces', '"Tiro Bangla"', '"Noto Serif Bengali"', 'serif'],
        body: ['Archivo', '"Hind Siliguri"', '"Noto Sans Bengali"', 'sans-serif'],
      },
      maxWidth: {
        prose: '68ch',
      },
    },
  },
  plugins: [],
}
