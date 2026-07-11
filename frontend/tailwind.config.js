/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#09090b", // Deep dark background
        card: "#18181b",       // Slate gray cards
        accent: "#4f46e5",     // Indigo core
        success: "#10b981",    // Emerald green
        warning: "#f59e0b",    // Amber yellow
        error: "#ef4444",      // Rose red
      },
    },
  },
  plugins: [],
};
