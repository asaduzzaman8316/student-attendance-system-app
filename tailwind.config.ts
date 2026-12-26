import type { Config } from "tailwindcss";

/**
 * Color palette (single source of truth for the whole design)
 * ------------------------------------------------------------
 * primary  Deep Teal   #0F766E  actions, active states, brand
 * primary-dark         #115E59  hover / pressed
 * primary-soft         #CCFBF1  soft teal backgrounds
 * ink      Deep Navy   #0B1220  sidebar, headings, ID card header
 * ink-soft             #1E293B  secondary dark surfaces
 * background           #F4F7F7  app background
 * surface              #FFFFFF  cards
 * muted                #64748B  secondary text
 * border               #E2E8F0  hairlines
 * success              #15803D  present
 * warning              #D97706  late
 * danger               #DC2626  absent / errors
 * info                 #2563EB  leave / info
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#0F766E",
          dark: "#115E59",
          soft: "#CCFBF1",
          faint: "#F0FDF9",
        },
        ink: { DEFAULT: "#0B1220", soft: "#1E293B" },
        background: "#F4F7F7",
        surface: "#FFFFFF",
        muted: "#64748B",
        line: "#E2E8F0",
        success: "#15803D",
        warning: "#D97706",
        danger: "#DC2626",
        info: "#2563EB",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["'Plus Jakarta Sans'", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: { card: "20px" },
      boxShadow: {
        card: "0 1px 3px rgba(11,18,32,0.06), 0 8px 24px rgba(11,18,32,0.05)",
        pop: "0 24px 60px rgba(11,18,32,0.22)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateX(-12px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in": "fade-in 0.3s ease both",
        "scale-in": "scale-in 0.25s cubic-bezier(0.22,1,0.36,1) both",
        "slide-in": "slide-in 0.35s cubic-bezier(0.22,1,0.36,1) both",
      },
    },
  },
  plugins: [],
};

export default config;
