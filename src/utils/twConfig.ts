import { create } from "twrnc";

export const tw = create({
  theme: {
    colors: {
      // Primary Colors - Pink Theme
      "primary-50": "#fdf2f8", // Very light pink
      "primary-100": "#fce7f3", // Light pink
      "primary-200": "#fbcfe8", // Soft pink
      "primary-300": "#f9a8d4", // Medium pink
      "primary-400": "#f472b6", // Bright pink
      "primary-500": "#ec4899", // Main pink
      "primary-600": "#db2777", // Deep pink
      "primary-700": "#be185d", // Dark pink
      "primary-800": "#9d174d", // Darker pink
      "primary-900": "#831843", // Deepest pink

      // Neutral Colors
      white: "#ffffff",
      black: "#000000",
      "neutral-50": "#fafafa", // Off-white
      "neutral-100": "#f5f5f5", // Light gray
      "neutral-200": "#e5e5e5", // Soft gray
      "neutral-300": "#d4d4d4", // Medium gray
      "neutral-400": "#a3a3a3", // Gray
      "neutral-500": "#737373", // Dark gray
      "neutral-600": "#525252", // Darker gray
      "neutral-700": "#404040", // Charcoal
      "neutral-800": "#262626", // Dark charcoal
      "neutral-900": "#171717", // Almost black

      // Semantic Colors - Full range
      "success-50": "#f0fdf4",
      "success-100": "#dcfce7",
      "success-200": "#bbf7d0",
      "success-300": "#86efac",
      "success-400": "#4ade80",
      "success-500": "#22c55e",
      "success-600": "#16a34a",
      "success-700": "#15803d",
      "success-800": "#166534",
      "success-900": "#14532d",

      "warning-50": "#fffbeb",
      "warning-100": "#fef3c7",
      "warning-200": "#fde68a",
      "warning-300": "#fcd34d",
      "warning-400": "#fbbf24",
      "warning-500": "#f59e0b",
      "warning-600": "#d97706",
      "warning-700": "#b45309",
      "warning-800": "#92400e",
      "warning-900": "#78350f",

      "danger-50": "#fef2f2",
      "danger-100": "#fee2e2",
      "danger-200": "#fecaca",
      "danger-300": "#fca5a5",
      "danger-400": "#f87171",
      "danger-500": "#ef4444",
      "danger-600": "#dc2626",
      "danger-700": "#b91c1c",
      "danger-800": "#991b1b",
      "danger-900": "#7f1d1d",

      "info-50": "#eff6ff",
      "info-100": "#dbeafe",
      "info-200": "#bfdbfe",
      "info-300": "#93c5fd",
      "info-400": "#60a5fa",
      "info-500": "#3b82f6",
      "info-600": "#2563eb",
      "info-700": "#1d4ed8",
      "info-800": "#1e40af",
      "info-900": "#1e3a8a",

      // Rachel's Hand Specific Colors
      "rachel-pink": "#ec4899",
      "rachel-purple": "#8b5cf6",
      "rachel-green": "#22c55e",
      "rachel-blue": "#3b82f6",
      "rachel-yellow": "#f59e0b",
      "rachel-orange": "#f97316",

      // Custom Colors yang digunakan di kode
      "dark-charcoal": "#374151", // Untuk teks utama
      "gray-light": "#E5E7EB", // Border light
      "gray-medium": "#9CA3AF", // Teks secondary
      "dark-gray": "#6B7280", // Teks medium

      // Blue variants
      "blue-50": "#EFF6FF",
      "blue-100": "#DBEAFE",
      "blue-800": "#1E40AF",
      "blue-500": "#3B82F6",
      "blue-600": "#2563EB",
      "blue-700": "#1D4ED8",

      // Gray variants
      "gray-50": "#F9FAFB",
      "gray-100": "#F3F4F6",
      "gray-200": "#E5E7EB",
      "gray-300": "#D1D5DB",
      "gray-400": "#9CA3AF",
      "gray-500": "#6B7280",
      "gray-600": "#4B5563",
      "gray-700": "#374151",
      "gray-800": "#1F2937",
      "gray-900": "#111827",

      // Green variants
      "green-100": "#D1FAE5",
      "green-50": "#ECFDF5",
      "green-800": "#065F46",
      "green-500": "#10B981",
      "green-600": "#059669",
      "green-700": "#047857",

      // Red variants
      "red-500": "#EF4444",
      "red-600": "#DC2626",
      "red-700": "#B91C1C",
      "red-50": "#FEF2F2",
      "red-100": "#FEE2E2",

      // Yellow variants
      "yellow-50": "#FFFBEB",
      "yellow-100": "#FEF3C7",
      "yellow-700": "#B45309",
      "yellow-800": "#92400E",

      // Orange variants
      "orange-50": "#FFF7ED",
      "orange-100": "#FFEDD5",
      "orange-700": "#C2410C",
      "orange-800": "#9A3412",

      //pink variants
      "pink-50": "#FDF2F8",
      "pink-100": "#FCE7F3",
      "pink-700": "#BE185D",
      "pink-800": "#9D174D",
      "pink-500": "#EC4899",
      "pink-600": "#DB2777",

      // violet variants
      "violet-50": "#F5F3FF",
      "violet-100": "#EDE9FE",
      "violet-700": "#7C3AED",
      "violet-800": "#6D28D9",
      "violet-500": "#8B5CF6",
      "violet-600": "#7C3AED",

      // For gradients and accents
      "light-pink": "#FCE7F3",
      "light-purple": "#EDE9FE",
      "light-blue": "#E0F2FE",
      "light-green": "#D1FAE5",
      "light-yellow": "#FEF3C7",

      // Social colors
      instagram: "#E4405F",
      whatsapp: "#25D366",
      facebook: "#1877F2",
      tiktok: "#000000",
    },
    extend: {
      // Custom spacing jika diperlukan
      spacing: {
        "18": "4.5rem",
        "88": "22rem",
        "128": "32rem",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },
    },
  },
});

// Helper functions untuk shadow dan border radius
export const shadowStyles = {
  soft: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
  },
  medium: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
  },
  hard: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 30,
    elevation: 8,
  },
  innerPink: {
    shadowColor: "#ec4899",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
};

export default tw;
