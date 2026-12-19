/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#eafbfd',
          100: '#d5f6f9',
          200: '#abeaf1',
          300: '#67d7e6',
          400: '#28c5da',
          500: '#00b8d9',
          600: '#008fa6',
          700: '#006b7a',
          800: '#005a67',
          900: '#004d5a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
