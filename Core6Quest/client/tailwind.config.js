/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#060911',
        storm: '#0B1221',
        cyanHud: '#38BDF8',
        amberHud: '#F59E0B',
        crimsonCrest: '#DC2626',
      },
    },
  },
  plugins: [],
};
