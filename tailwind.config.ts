import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./client/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      /* -----------------------------
       * Spacing
       * ----------------------------- */
      spacing: {
        "30": "7.5rem", // 120px → py-30
      },

      /* -----------------------------
       * Fonts
       * ----------------------------- */
      fontFamily: {
        // Global default
        sans: ["Nunito", "sans-serif"],

        // Explicit utilities
        nunito: ["Nunito", "sans-serif"],
        larken: ["Larken", "serif"],
        hellix: ["hellix", "serif"],
      },

      /* -----------------------------
       * Colors
       * ----------------------------- */
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },

        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },

        burgundy: {
          50: "hsl(var(--burgundy-50))",
          100: "hsl(var(--burgundy-100))",
          200: "hsl(var(--burgundy-200))",
          300: "hsl(var(--burgundy-300))",
          400: "hsl(var(--burgundy-400))",
          500: "hsl(var(--burgundy-500))",
          600: "hsl(var(--burgundy-600))",
          700: "hsl(var(--burgundy-700))",
        },

        peach: {
          50: "hsl(var(--peach-50))",
          100: "hsl(var(--peach-100))",
          200: "hsl(var(--peach-200))",
          300: "hsl(var(--peach-300))",
          400: "hsl(var(--peach-400))",
          500: "hsl(var(--peach-500))",
          600: "hsl(var(--peach-600))",
          700: "hsl(var(--peach-700))",
        },

        navy: {
          50: "hsl(var(--navy-50))",
          100: "hsl(var(--navy-100))",
          200: "hsl(var(--navy-200))",
          300: "hsl(var(--navy-300))",
          400: "hsl(var(--navy-400))",
          500: "hsl(var(--navy-500))",
          600: "hsl(var(--navy-600))",
          700: "hsl(var(--navy-700))",
        },

        brown: {
          50: "hsl(var(--brown-50))",
          100: "hsl(var(--brown-100))",
          200: "hsl(var(--brown-200))",
          300: "hsl(var(--brown-300))",
          400: "hsl(var(--brown-400))",
          500: "hsl(var(--brown-500))",
          600: "hsl(var(--brown-600))",
          700: "hsl(var(--brown-700))",
        },

        cream: {
          50: "hsl(var(--cream-50))",
          100: "hsl(var(--cream-100))",
          200: "hsl(var(--cream-200))",
          300: "hsl(var(--cream-300))",
        },
      },

      /* -----------------------------
       * Border Radius
       * ----------------------------- */
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },

      /* -----------------------------
       * Animations
       * ----------------------------- */
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-up": {
          from: { transform: "translateY(10px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "slide-up": "slide-up 0.3s ease-out",
      },

      /* -----------------------------
       * Max Width
       * ----------------------------- */
      maxWidth: {
        "7xl": "1388px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
