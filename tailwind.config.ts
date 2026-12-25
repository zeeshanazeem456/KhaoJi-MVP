import type { Config } from "tailwindcss";

/** KhaoJi v2 tokens — clean red & white, photo-led (matches the team mockup). */
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        red: { DEFAULT: "#E31B23", dark: "#BE141B", light: "#FDECEC", soft: "#FFF5F5" },
        ink: { DEFAULT: "#1B1B1F", muted: "#6E6E76", faint: "#A3A3AA" },
        line: "#EDEDF0",
        mist: "#F6F6F8",
        star: "#F5A623",
        ok: { DEFAULT: "#1E9E5A", light: "#E6F6EE" },
        info: { DEFAULT: "#2563EB", light: "#EAF1FE" },
        warn: { DEFAULT: "#B26B00", light: "#FFF4E0" },
      },
      fontFamily: {
        sans: ["Poppins", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(27,27,31,.04), 0 4px 16px rgba(27,27,31,.06)",
        lift: "0 8px 28px rgba(227,27,35,.28)",
      },
    },
  },
  plugins: [],
} satisfies Config;
