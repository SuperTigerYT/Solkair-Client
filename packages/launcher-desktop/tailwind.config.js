/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        "surface-primary": "#0d0f12",
        "surface-secondary": "#151921",
        "surface-elevated": "#1e2430",
        accent: "#10b981",
        "accent-hover": "#059669",
        "text-muted": "#9ca3af",
        border: "#2a3140"
      }
    }
  },
  plugins: []
};
