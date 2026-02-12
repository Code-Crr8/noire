const sharedConfig = require("@repo/tailwind-config");

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [sharedConfig],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
     './src/app/**/*.{ts,tsx}',       // Your existing frontend path
    './src/collections/**/*.{ts,tsx}', // Good to have for Payload
    './src/admin/**/*.{ts,tsx}',      // <-- ADD THIS LINE
    './src/components/**/*.{ts,tsx}', // Your existing components path
  ],
};