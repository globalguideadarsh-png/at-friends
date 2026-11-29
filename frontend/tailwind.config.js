/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#020617",
          900: "#0f172a",
          800: "#1e293b",
          700: "#334155"
        },
        skybrand: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          400: "#38bdf8",
          500: "#0ea5e9",
          600: "#0284c7"
        }
      },
      fontFamily: {
        sans: [
          "Inter",
          "Noto Sans Devanagari",
          "Noto Sans Bengali",
          "Noto Sans Gujarati",
          "Noto Sans Tamil",
          "Noto Sans Telugu",
          "Noto Sans Kannada",
          "Noto Sans Malayalam",
          "Noto Sans Gurmukhi",
          "Noto Sans Oriya",
          "Noto Nastaliq Urdu",
          "system-ui",
          "sans-serif"
        ]
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(15, 23, 42, 0.06)",
        card: "0 10px 30px -5px rgba(15, 23, 42, 0.08)"
      }
    }
  },
  plugins: []
};
