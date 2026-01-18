import { create } from "twrnc";

export const tw = create({
  theme: {
    colors: {
      // Tema Pink ke Hitaman
      "dark-charcoal": "#0a0a0a",
      "dark-gray": "#1a1a1a",

      // Pink variations
      "pink-light": "#fce7f3",
      "pink-medium": "#f472b6",
      "pink-dark": "#ec4899",
      "pink-darker": "#be185d",

      // Gray variations
      "gray-light": "#d1d5db",
      "gray-medium": "#9ca3af",
      "gray-dark": "#4b5563",
      "gray-darker": "#374151",

      // Status colors
      "green-status": "#34d399",
      "red-status": "#fb7185",
      "blue-status": "#60a5fa",

      // Keep original for compatibility
      "rachel-pink": "#FF2D55",
      "rachel-purple": "#7B61FF",
      "rachel-green": "#4CD964",
      "rachel-blue": "#5AC8FA",
    },
  },
});

export default tw;
