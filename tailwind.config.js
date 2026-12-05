/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './context/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        wa: { DEFAULT: '#00A884', dark: '#008069', light: '#d9fdd3' },
        navy: '#111B21',
        side: '#202C33',
        panel: '#0b141a',
      },
      fontFamily: { sans: ['Inter', 'Segoe UI', 'Helvetica Neue', 'Arial', 'sans-serif'] },
    },
  },
  plugins: [],
};
