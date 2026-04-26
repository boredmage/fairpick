import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

export default {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-google-sans)", ...defaultTheme.fontFamily.sans],
        mono: ["var(--font-geist-mono)", ...defaultTheme.fontFamily.mono],
      },
      colors: {
        // Accent used sparingly for "picked" / success / primary emphasis
        accent: {
          DEFAULT: "#10b981", // emerald-500
          dark: "#047857", // emerald-700
          soft: "#ecfdf5", // emerald-50
        },
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(0,0,0,0.04)",
      },
    },
  },
  plugins: [],
} satisfies Config;
