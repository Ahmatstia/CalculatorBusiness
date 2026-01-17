import { Product, SaleRecord } from "../types";

export const businessCalculations = {
  // Calculate margin percentage
  calculateMargin(cost: number, sellingPrice: number): number {
    if (sellingPrice === 0) return 0;
    return ((sellingPrice - cost) / sellingPrice) * 100;
  },

  // Calculate markup percentage
  calculateMarkup(cost: number, sellingPrice: number): number {
    if (cost === 0) return 0;
    return ((sellingPrice - cost) / cost) * 100;
  },

  // Calculate profit per unit
  calculateProfitPerUnit(cost: number, sellingPrice: number): number {
    return sellingPrice - cost;
  },

  // Calculate Break Even Point (BEP) in units
  calculateBEP(
    fixedCost: number,
    sellingPrice: number,
    variableCost: number,
  ): number {
    if (sellingPrice - variableCost === 0) return 0;
    return Math.ceil(fixedCost / (sellingPrice - variableCost));
  },

  // Calculate required sales to reach target profit
  calculateRequiredSales(
    fixedCost: number,
    variableCost: number,
    sellingPrice: number,
    targetProfit: number,
  ): number {
    const contributionMargin = sellingPrice - variableCost;
    if (contributionMargin === 0) return 0;
    return Math.ceil((fixedCost + targetProfit) / contributionMargin);
  },

  // Calculate total profit from sales
  calculateTotalProfit(sales: SaleRecord[], products: Product[]): number {
    let totalProfit = 0;

    sales.forEach((sale) => {
      const product = products.find((p) => p.id === sale.productId);
      if (product) {
        const profitPerUnit = product.sellingPrice - product.costPerUnit;
        totalProfit += profitPerUnit * sale.quantity;
      }
    });

    return totalProfit;
  },

  // Calculate total revenue from sales
  calculateTotalRevenue(sales: SaleRecord[], products: Product[]): number {
    let totalRevenue = 0;

    sales.forEach((sale) => {
      const product = products.find((p) => p.id === sale.productId);
      if (product) {
        totalRevenue += product.sellingPrice * sale.quantity;
      }
    });

    return totalRevenue;
  },

  // Calculate total capital invested in inventory
  calculateTotalCapital(products: Product[]): number {
    return products.reduce((total, product) => {
      return total + product.costPerUnit * product.targetSales;
    }, 0);
  },

  // Calculate business health score (0-100)
  calculateBusinessHealthScore(
    profitMargin: number,
    inventoryTurnover: number,
    cashFlowPositive: boolean,
    salesTrend: "up" | "stable" | "down",
  ): number {
    let score = 0;

    // Profit margin component (0-40 points)
    if (profitMargin > 50) score += 40;
    else if (profitMargin > 30) score += 30;
    else if (profitMargin > 20) score += 20;
    else if (profitMargin > 10) score += 10;

    // Inventory turnover component (0-30 points)
    if (inventoryTurnover > 12)
      score += 30; // Monthly turnover
    else if (inventoryTurnover > 6) score += 20;
    else if (inventoryTurnover > 3) score += 10;

    // Cash flow component (0-20 points)
    if (cashFlowPositive) score += 20;

    // Sales trend component (0-10 points)
    if (salesTrend === "up") score += 10;
    else if (salesTrend === "stable") score += 5;

    return Math.min(score, 100);
  },

  // Calculate daily sales target based on monthly target
  calculateDailyTarget(
    monthlyTarget: number,
    daysInMonth: number,
    dayOfMonth: number,
  ): {
    targetToDate: number;
    remainingDays: number;
    dailyRequired: number;
  } {
    const targetToDate = (monthlyTarget / daysInMonth) * dayOfMonth;
    const remainingDays = daysInMonth - dayOfMonth;
    const dailyRequired =
      remainingDays > 0 ? (monthlyTarget - targetToDate) / remainingDays : 0;

    return {
      targetToDate,
      remainingDays,
      dailyRequired,
    };
  },

  // Simulate price change impact
  simulatePriceChange(
    currentPrice: number,
    newPrice: number,
    currentSales: number,
    priceElasticity: number,
  ): {
    newSales: number;
    revenueChange: number;
    profitChange: number;
    marginChange: number;
  } {
    const priceChangePercent = ((newPrice - currentPrice) / currentPrice) * 100;
    const salesChangePercent = -priceElasticity * (priceChangePercent / 100);

    const newSales = currentSales * (1 + salesChangePercent);
    const currentRevenue = currentPrice * currentSales;
    const newRevenue = newPrice * newSales;
    const revenueChange =
      ((newRevenue - currentRevenue) / currentRevenue) * 100;

    // Assuming cost per unit remains constant
    const costPerUnit = currentPrice * 0.6; // Example: 40% margin
    const currentProfit = (currentPrice - costPerUnit) * currentSales;
    const newProfit = (newPrice - costPerUnit) * newSales;
    const profitChange = ((newProfit - currentProfit) / currentProfit) * 100;

    const currentMargin = ((currentPrice - costPerUnit) / currentPrice) * 100;
    const newMargin = ((newPrice - costPerUnit) / newPrice) * 100;
    const marginChange = newMargin - currentMargin;

    return {
      newSales: Math.round(newSales),
      revenueChange: parseFloat(revenueChange.toFixed(2)),
      profitChange: parseFloat(profitChange.toFixed(2)),
      marginChange: parseFloat(marginChange.toFixed(2)),
    };
  },
};
