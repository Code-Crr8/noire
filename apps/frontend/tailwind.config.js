const sharedConfig = require("@repo/tailwind-config");

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Use the presets array to import the shared config
  presets: [sharedConfig],
  // Add the paths to all of your template files
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      // ... (container settings)
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))", // Main page background
        foreground: "hsl(var(--foreground))", // Main text color
        primary: {
          DEFAULT: "hsl(var(--primary))", // Main buttons, primary actions
          foreground: "hsl(var(--primary-foreground))", // Text on primary buttons
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))", // Lighter sections, secondary buttons
          foreground: "hsl(var(--secondary-foreground))", // Text on secondary elements
        },
        destructive: {
          // ... (keep default)
        },
        muted: {
          // ... (keep default)
        },
        accent: {
          DEFAULT: "hsl(var(--accent))", // The purple outline and other highlights
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          // ... (keep default)
        },
        card: {
          DEFAULT: "hsl(var(--card))", // Background of your product cards
          foreground: "hsl(var(--card-foreground))", // Text inside cards
        },
      },
    },
  },
};