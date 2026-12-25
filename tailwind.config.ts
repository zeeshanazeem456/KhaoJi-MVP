import type { Config } from "tailwindcss";

/** KhaoJi colours and sizes, taken from the team design: red, white and near-black, photo-led. */
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        red: { DEFAULT: "#D90A1E", dark: "#B00718", deep: "#8F0E19", light: "#FDE8EA", soft: "#FEF3F4" },
        ink: { DEFAULT: "#17171A", muted: "#606068", faint: "#8A8A92" },
        line: "#ECECEE",
        mist: "#F5F5F5",
        cream: "#FBF8F4",
        star: "#FF5A1F",
        ok: { DEFAULT: "#1E9E5A", light: "#E6F6EE" },
        info: { DEFAULT: "#2563EB", light: "#EAF1FE" },
        warn: { DEFAULT: "#B26B00", light: "#FFF4E0" },
      },
      fontFamily: {
        sans: ['"Google Sans"', "system-ui", "sans-serif"],
      },
      maxWidth: { site: "1240px" },
      boxShadow: {
        card: "0 1px 2px rgba(23,23,26,.04), 0 6px 20px rgba(23,23,26,.07)",
        lift: "0 8px 24px rgba(217,10,30,.26)",
        sheet: "0 -8px 30px rgba(23,23,26,.10)",
      },
      keyframes: {
        rise: { from: { transform: "translateY(24px)", opacity: "0" }, to: { transform: "none", opacity: "1" } },
        fill: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
      },
      animation: { rise: "rise .22s ease-out" },
    },
  },
  plugins: [],
} satisfies Config;
