import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: {
    extend: {
      colors: {
        ink: '#17211b',
        moss: '#496b54',
        mint: '#dcefe2',
        citrus: '#f3c950',
        clay: '#b85f38',
      },
    },
  },
  plugins: [],
} satisfies Config
