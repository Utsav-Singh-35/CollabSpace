/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#FFD60A",
        "primary-dark": "#F5C800",
        background: "#ffffff",
        surface: "#f9f9fb",
        "surface-2": "#f2f2f7",
        secondary: "#6e6e73",
        text: "#1C1C1E",
        accent: "#CC7722",
        border: "#e5e5ea",
        "border-dark": "#d1d1d6",
      },
    },
  },
  plugins: [],
};
