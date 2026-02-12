const sharedConfig = require("@repo/tailwind-config");

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [sharedConfig],
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // 1. Font Fix (This part was correct)
      fontFamily: {
        sans: ['var(--font-family)', 'sans-serif'],
        serif: ['var(--font-family)', 'serif'],
      },
      
      // 2. Color Mapping (The Critical Fix)
      // We map standard Tailwind/Shadcn names to your M3 variables.
      colors: {
        // Base Layout
        background: 'var(--md-sys-color-background)',
        foreground: 'var(--md-sys-color-on-background)',
        
        // Primary Actions (Buttons, Links)
        primary: {
          DEFAULT: 'var(--md-sys-color-primary)',
          foreground: 'var(--md-sys-color-on-primary)',
        },
        
        // Secondary Actions
        secondary: {
          DEFAULT: 'var(--md-sys-color-secondary)',
          foreground: 'var(--md-sys-color-on-secondary)',
        },
        
        // Cards & Surfaces
        card: {
          DEFAULT: 'var(--md-sys-color-surface-container-low)', // Use the card color we set up
          foreground: 'var(--md-sys-color-on-surface)',
        },
        popover: {
          DEFAULT: 'var(--md-sys-color-surface)',
          foreground: 'var(--md-sys-color-on-surface)',
        },

        // UI Elements (Borders, Inputs)
        border: 'var(--md-sys-color-outline-variant)',
        input: 'var(--md-sys-color-outline)',
        ring: 'var(--md-sys-color-primary)', // Focus rings
        
        // Error States
        destructive: {
          DEFAULT: 'var(--md-sys-color-error)',
          foreground: 'var(--md-sys-color-on-error)',
        },

        // --- EXPOSE RAW M3 VARIABLES (For custom components) ---
        surface: 'var(--md-sys-color-surface)',
        'on-surface': 'var(--md-sys-color-on-surface)',
        'surface-variant': 'var(--md-sys-color-surface-variant)',
        'on-surface-variant': 'var(--md-sys-color-on-surface-variant)',
        outline: 'var(--md-sys-color-outline)',
        'outline-variant': 'var(--md-sys-color-outline-variant)',
        
        // Container Roles (Critical for Cards)
        'surface-container-lowest': 'var(--md-sys-color-surface-container-lowest)',
        'surface-container-low': 'var(--md-sys-color-surface-container-low)',
        'surface-container': 'var(--md-sys-color-surface-container)',
        'surface-container-high': 'var(--md-sys-color-surface-container-high)',
        'surface-container-highest': 'var(--md-sys-color-surface-container-highest)',
      },
    },
  },
  plugins: [],
};