/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Prompt", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["Prompt", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
