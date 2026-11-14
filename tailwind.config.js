/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          900: '#0c3626',
          800: '#14533C', // Main Brand / Sidebar Emerald
          700: '#186349',
          600: '#1B7A56', // Action buttons / CTA
          500: '#23966b',
          100: '#e1f5ec',
          50: '#edf9f3',
        },
        sage: {
          50: '#F6F8F7',  // Main App Background
          100: '#edf2ee',
          200: '#dce5de',
        },
        amberBadge: {
          DEFAULT: '#D97706',
          bg: '#FEF3C7',
          text: '#92400E',
          soft: '#FFF7ED',
          border: '#FED7AA',
        },
        activeBadge: {
          bg: '#E6F4EA',
          text: '#137333',
        },
        slateText: {
          dark: '#1E293B',
          muted: '#64748B',
          light: '#94A3B8',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        'panel': '0 4px 6px -1px rgba(0, 0, 0, 0.04), 0 2px 4px -1px rgba(0, 0, 0, 0.02)',
      }
    },
  },
  plugins: [],
}

