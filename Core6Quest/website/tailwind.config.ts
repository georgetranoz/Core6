import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        tactical: ['Rajdhani', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: '#06090F',
        slatecard: '#0D131F',
        tactical: {
          cyan: '#38BDF8',
          teal: '#22D3EE',
          amber: '#F59E0B',
          crimson: '#EF4444',
          emerald: '#10B981',
        },
      },
    },
  },
  plugins: [],
};

export default config;
