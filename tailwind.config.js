// Precision-engineering dark palette. `lab.*` is used all over the JS-generated markup,
// so changing it here re-themes every panel, card and modal at once.
export default {
  content: ["./index.html", "./src/**/*.js"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        lab: {
          bg: "#090D16",      // app background (deep obsidian)
          panel: "#0F1623",   // panels / cards
          card: "#161F30",    // inputs, sub-cards
          hover: "#1E293B",   // hover surface
          border: "#222A38",  // = rgba(148,163,184,.14) over the panel colour (hex so /opacity modifiers work)
          accent: "#38BDF8",  // the only brand accent
          accent2: "#F59E0B",
          danger: "#EF4444",
          success: "#10B981",
        },
      },
    },
  },
};
