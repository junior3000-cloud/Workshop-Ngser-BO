const path = require('path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Chemins absolus : évite la purge quand `ng serve` est lancé hors de la racine du projet
  content: [
    path.join(__dirname, 'src/**/*.{html,ts}'),
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 3px 0 rgb(15 23 42 / 0.05), 0 1px 2px -1px rgb(15 23 42 / 0.04)',
      },
    },
  },
  plugins: [],
};
