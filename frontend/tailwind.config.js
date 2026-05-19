/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Semantic tokens. Every value is a CSS variable holding an
        // "R G B" triplet so the same class works in light and dark.
        bg: "rgb(var(--c-bg) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        "surface-2": "rgb(var(--c-surface-2) / <alpha-value>)",
        fg: "rgb(var(--c-fg) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        faint: "rgb(var(--c-faint) / <alpha-value>)",
        border: "rgb(var(--c-border) / <alpha-value>)",

        brand: {
          DEFAULT: "rgb(var(--c-brand) / <alpha-value>)",
          dark: "rgb(var(--c-brand-dark) / <alpha-value>)",
          fg: "rgb(var(--c-brand-fg) / <alpha-value>)",
          soft: "rgb(var(--c-brand-soft) / <alpha-value>)",
          "soft-fg": "rgb(var(--c-brand-soft-fg) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--c-accent) / <alpha-value>)",
          fg: "rgb(var(--c-accent-fg) / <alpha-value>)",
          soft: "rgb(var(--c-accent-soft) / <alpha-value>)",
          "soft-fg": "rgb(var(--c-accent-soft-fg) / <alpha-value>)",
        },
        warn: {
          soft: "rgb(var(--c-warn-soft) / <alpha-value>)",
          "soft-fg": "rgb(var(--c-warn-soft-fg) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "rgb(var(--c-danger) / <alpha-value>)",
          fg: "rgb(var(--c-danger-fg) / <alpha-value>)",
        },
      },
      fontFamily: {
        // LinkedIn-style professional system stack: native, neutral, fast.
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgb(var(--c-shadow) / 0.04), 0 8px 24px rgb(var(--c-shadow) / 0.06)",
        "card-hover":
          "0 2px 4px rgb(var(--c-shadow) / 0.06), 0 16px 40px rgb(var(--c-shadow) / 0.12)",
      },
      backgroundImage: {
        "brand-gradient":
          "linear-gradient(135deg, rgb(var(--c-brand)) 0%, rgb(var(--c-accent)) 100%)",
        "hero-glow":
          "radial-gradient(60% 60% at 50% 0%, rgb(var(--c-brand) / 0.18) 0%, transparent 70%)",
      },
    },
  },
  plugins: [],
};
