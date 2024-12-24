import forms from "@tailwindcss/forms";
/** @type {import('tailwindcss').Config} */
export default {
  separator: "_",
  content: ["./src/js/**/*.js", "./src/index.html"],
  theme: {
    extend: {
      colors: {
        loulou: "#532949",
        equator: "#e1b965",
      },
      padding: ({ theme }) => theme("spacing"),
      minHeight: ({ theme }) => theme("spacing"),
      maxHeight: ({ theme }) => theme("spacing"),
      minWidth: ({ theme }) => theme("spacing"),
      maxWidth: ({ theme }) => theme("spacing"),
      width: ({ theme }) => theme("spacing"),
      height: ({ theme }) => theme("spacing"),
      spacing: {
        "0-5": "0.125rem",
        "1-5": "0.375rem",
        "2-5": "0.625rem",
        "3-5": "0.875rem",
      },
      fontFamily: { barlow: ["'Barlow'", "sans-serif"] },
    },
  },
  plugins: [forms],
};
