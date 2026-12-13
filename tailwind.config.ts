import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { canvas: '#F6F4EF', ink: '#161615', forest: '#0E7A5F', coral: '#E0533C' },
      fontFamily: { sans: ['DM Sans Variable', 'sans-serif'], display: ['Bricolage Grotesque Variable', 'sans-serif'] },
    },
  },
} satisfies Config;
