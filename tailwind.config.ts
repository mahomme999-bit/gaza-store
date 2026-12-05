import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: { olive: '#66804a', cream: '#faf8f2', ink: '#203026' },
      boxShadow: { soft: '0 8px 30px rgba(32,48,38,.08)' }
    }
  },
  plugins: []
} satisfies Config;
