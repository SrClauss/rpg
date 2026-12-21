/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rpg: {
          bg: '#020617',         // slate-950 base
          panel: '#0f172a',      // slate-900 panel
          subpanel: '#1e293b',   // slate-800 subpanel
          border: '#334155',     // slate-700 border
          accent: '#38bdf8',     // sky-400 accent
          haloNormal: '#38bdf8', // Cyan/sky for normal movement halo
          haloDash: '#f59e0b',   // Amber for dash movement halo
          hpHigh: '#10b981',     // Emerald-500
          hpMid: '#eab308',      // Yellow-500
          hpLow: '#ef4444',      // Red-500
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
};
