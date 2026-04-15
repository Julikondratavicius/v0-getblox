/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2a6b4a',
          light: '#5dba84',
          lighter: '#f4f9f4',
        },
        surface: '#ffffff',
        bg: '#fafaf8',
        border: '#edece7',
        text: {
          title: '#302f2b',
          body: '#5e5d5c',
          muted: '#8f8e8b',
        },
      },
      fontFamily: {
        sans: ['System'],
      },
    },
  },
  plugins: [],
}
