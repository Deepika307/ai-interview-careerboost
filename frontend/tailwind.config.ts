import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#111111",
        sand: "#f7f0e8",
        ember: "#e85d04",
        spruce: "#1b4332",
        gold: "#ffba08",
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 18px 50px rgba(17, 17, 17, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
