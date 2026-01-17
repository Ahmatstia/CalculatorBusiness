import AsyncStorage from "@react-native-async-storage/async-storage";
import { Product, SaleRecord } from "../types";

const STORAGE_KEYS = {
  PRODUCTS: "@rachels_hand:products",
  SALES: "@rachels_hand:sales",
  TARGETS: "@rachels_hand:targets",
};

export const storage = {
  // Products
  async saveProduct(product: Product): Promise<void> {
    try {
      const existingProducts = await this.getProducts();
      const updatedProducts = [...existingProducts, product];
      await AsyncStorage.setItem(
        STORAGE_KEYS.PRODUCTS,
        JSON.stringify(updatedProducts),
      );
    } catch (error) {
      console.error("Error saving product:", error);
    }
  },

  async getProducts(): Promise<Product[]> {
    try {
      const productsJson = await AsyncStorage.getItem(STORAGE_KEYS.PRODUCTS);
      return productsJson ? JSON.parse(productsJson) : [];
    } catch (error) {
      console.error("Error getting products:", error);
      return [];
    }
  },

  async updateProduct(
    productId: string,
    updates: Partial<Product>,
  ): Promise<void> {
    try {
      const products = await this.getProducts();
      const updatedProducts = products.map((p) =>
        p.id === productId ? { ...p, ...updates } : p,
      );
      await AsyncStorage.setItem(
        STORAGE_KEYS.PRODUCTS,
        JSON.stringify(updatedProducts),
      );
    } catch (error) {
      console.error("Error updating product:", error);
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    try {
      const products = await this.getProducts();
      const filteredProducts = products.filter((p) => p.id !== productId);
      await AsyncStorage.setItem(
        STORAGE_KEYS.PRODUCTS,
        JSON.stringify(filteredProducts),
      );
    } catch (error) {
      console.error("Error deleting product:", error);
    }
  },

  // Sales
  async recordSale(sale: SaleRecord): Promise<void> {
    try {
      const existingSales = await this.getSales();
      const updatedSales = [...existingSales, sale];
      await AsyncStorage.setItem(
        STORAGE_KEYS.SALES,
        JSON.stringify(updatedSales),
      );
    } catch (error) {
      console.error("Error recording sale:", error);
    }
  },

  async getSales(): Promise<SaleRecord[]> {
    try {
      const salesJson = await AsyncStorage.getItem(STORAGE_KEYS.SALES);
      return salesJson ? JSON.parse(salesJson) : [];
    } catch (error) {
      console.error("Error getting sales:", error);
      return [];
    }
  },

  async getSalesByDateRange(
    startDate: Date,
    endDate: Date,
  ): Promise<SaleRecord[]> {
    try {
      const sales = await this.getSales();
      return sales.filter((sale) => {
        const saleDate = new Date(sale.date);
        return saleDate >= startDate && saleDate <= endDate;
      });
    } catch (error) {
      console.error("Error getting sales by date range:", error);
      return [];
    }
  },

  // Monthly Target
  async setMonthlyTarget(target: number): Promise<void> {
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const key = `${STORAGE_KEYS.TARGETS}_${currentYear}_${currentMonth}`;
      await AsyncStorage.setItem(key, JSON.stringify({ target }));
    } catch (error) {
      console.error("Error setting monthly target:", error);
    }
  },

  async getMonthlyTarget(): Promise<number> {
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const key = `${STORAGE_KEYS.TARGETS}_${currentYear}_${currentMonth}`;
      const targetJson = await AsyncStorage.getItem(key);
      return targetJson ? JSON.parse(targetJson).target : 0;
    } catch (error) {
      console.error("Error getting monthly target:", error);
      return 0;
    }
  },

  // Clear all data (for development)
  async clearAllData(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const filteredKeys = keys.filter((key) => key.includes("@rachels_hand"));
      await AsyncStorage.multiRemove(filteredKeys);
    } catch (error) {
      console.error("Error clearing data:", error);
    }
  },
};
