import { create } from "twrnc";

export const tw = create({
  theme: {
    extend: {
      colors: {
        "rachel-purple": "#7B61FF",
        "rachel-purple-light": "#9D8AFF",
        "rachel-purple-dark": "#5A42CC",
        "rachel-peach": "#FF9E7D",
        "rachel-peach-light": "#FFB59E",
        "rachel-peach-dark": "#E6896B",
        "rachel-green": "#4CD964",
        "rachel-green-light": "#6AE180",
        "rachel-green-dark": "#3AB752",
        "rachel-blue": "#5AC8FA",
        "rachel-orange": "#FF9500",
        "rachel-yellow": "#FFCC00",
        "rachel-pink": "#FF2D55",
      },
    },
  },
});

// Export a styled version of tw for direct component usage
export default tw;
