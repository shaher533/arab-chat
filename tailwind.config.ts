import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-cairo)", "system-ui", "sans-serif"],
        logo: ["var(--font-logo)", "var(--font-cairo)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
