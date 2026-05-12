/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Earth-toned agricultural fintech palette (per spec §9.1)
        primary: {
          DEFAULT: "#2D5016", // deep agricultural green
          50: "#F1F5EE",
          100: "#DCE5D2",
          200: "#B5C7A3",
          300: "#8FA873",
          400: "#688A44",
          500: "#4F6D33",
          600: "#3E5728",
          700: "#2D5016",
          800: "#1F360F",
          900: "#102108",
        },
        accent: {
          DEFAULT: "#C4870A", // amber / harvest gold
          50: "#FBF4E5",
          100: "#F4E0B4",
          200: "#EDC57E",
          300: "#E5AA48",
          400: "#D49918",
          500: "#C4870A",
          600: "#9B6B07",
          700: "#724E05",
          800: "#493202",
          900: "#1F1500",
        },
        risk: {
          low: "#2D7D46",
          moderate: "#D4A017",
          high: "#E8620A",
          speculative: "#C0392B",
        },
        bg: "#FAFAF7",
        surface: "#FFFFFF",
        ink: "#1A1A18",
        mute: "#6B7368",
        line: "#E7E5DD",
      },
      fontFamily: {
        display: ['"DM Serif Display"', '"Playfair Display"', "serif"],
        body: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        arabic: ["Cairo", '"IBM Plex Sans Arabic"', "system-ui", "sans-serif"],
        numeric: ['"DM Mono"', '"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 3px rgba(26,26,24,0.04), 0 1px 2px rgba(26,26,24,0.03)",
        card: "0 8px 28px rgba(26,26,24,0.06), 0 2px 8px rgba(26,26,24,0.04)",
      },
      borderRadius: {
        card: "14px",
      },
    },
  },
  plugins: [],
};
