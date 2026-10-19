/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#102542',
          green: '#087F5B',
          'green-hover': '#066347',
          mint: '#EAF7F1',
          slate: '#475569',
          yellow: '#F6B800',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(16, 37, 66, 0.05), 0 1px 2px -1px rgba(16, 37, 66, 0.05)',
        card: '0 4px 6px -1px rgba(16, 37, 66, 0.08), 0 2px 4px -2px rgba(16, 37, 66, 0.06)',
        elevated: '0 10px 15px -3px rgba(16, 37, 66, 0.1), 0 4px 6px -4px rgba(16, 37, 66, 0.05)',
      },
    },
  },
  plugins: [],
}
