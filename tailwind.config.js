/** @type {import('tailwindcss').Config} */
export default {
  separator: "_",
  content: ["./src/js/**/*.js", "./src/index.html"],
  theme: {
    extend: {
      fontFamily: { barlow: ["'Barlow'", "sans-serif"] },
    },
  },
  plugins: [],
};
