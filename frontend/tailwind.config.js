/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#B94E32",
        secondary: "#E87945",
        cream: "#F7F2EA",
        charcoal: "#252522",
        muted: "#77736C",
        border: "#E8DDCE",
        success: "#397653",
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', "sans-serif"],
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
