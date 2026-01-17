export interface Product {
  id: string;
  name: string;
  category: "dessert" | "drink" | "food" | "snack" | "other";
  costPerUnit: number;
  sellingPrice: number;
  margin: number; // calculated
  targetSales: number;
  createdAt: Date;
  notes?: string;
}

export interface SaleRecord {
  id: string;
  productId: string;
  quantity: number;
  date: Date;
  notes?: string;
}

export interface BusinessStats {
  totalCapital: number;
  totalRevenue: number;
  totalProfit: number;
  productsCount: number;
  salesCount: number;
}

export interface CalculatorInputs {
  bepQuantity?: number;
  targetProfit?: number;
  requiredSales?: number;
}

export interface EducationalContent {
  id: string;
  title: string;
  content: string;
  category: "margin" | "markup" | "bep" | "tips" | "case-study";
  difficulty: "easy" | "medium" | "advanced";
}
