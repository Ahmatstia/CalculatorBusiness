import { Product, SaleRecord } from "../types";

// Fungsi helper private (dipindahkan ke luar object)
const getDefaultSimulationResult = () => {
  return {
    newSales: 0,
    revenueChange: 0,
    profitChange: 0,
    marginChange: 0,
    currentRevenue: 0,
    newRevenue: 0,
    currentProfit: 0,
    newProfit: 0,
    priceChangePercent: 0,
    salesChangePercent: 0,
    isProfitable: false,
    recommendation: "maintain" as const,
  };
};

export const businessCalculations = {
  // === VALIDASI DASAR ===
  validateNumber(value: number, name: string = "Value"): boolean {
    return !isNaN(value) && isFinite(value) && value >= 0;
  },

  // === KALKULASI DASAR ===
  // Calculate margin percentage (profit dari harga jual)
  calculateMargin(cost: number, sellingPrice: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price")
    ) {
      return 0;
    }
    if (sellingPrice === 0) return 0;
    if (cost > sellingPrice)
      return -Math.abs(((cost - sellingPrice) / sellingPrice) * 100); // Kerugian
    return parseFloat(
      (((sellingPrice - cost) / sellingPrice) * 100).toFixed(2),
    );
  },

  // Calculate markup percentage (profit dari modal)
  calculateMarkup(cost: number, sellingPrice: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price")
    ) {
      return 0;
    }
    if (cost === 0) return sellingPrice > 0 ? Infinity : 0;
    if (sellingPrice < cost)
      return -Math.abs(((sellingPrice - cost) / cost) * 100); // Kerugian
    return parseFloat((((sellingPrice - cost) / cost) * 100).toFixed(2));
  },

  // Calculate profit per unit
  calculateProfitPerUnit(cost: number, sellingPrice: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price")
    ) {
      return 0;
    }
    return parseFloat((sellingPrice - cost).toFixed(2));
  },

  // Calculate selling price from cost and margin
  calculateSellingPriceFromMargin(cost: number, marginPercent: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(marginPercent, "Margin")
    ) {
      return 0;
    }
    if (marginPercent >= 100) return Infinity; // Margin tidak boleh 100% atau lebih
    if (marginPercent < 0) return cost * (1 - Math.abs(marginPercent) / 100); // Untuk margin negatif (rugi)
    const margin = marginPercent / 100;
    if (margin >= 1) return 0;
    return parseFloat((cost / (1 - margin)).toFixed(2));
  },

  // Calculate selling price from cost and markup
  calculateSellingPriceFromMarkup(cost: number, markupPercent: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(markupPercent, "Markup")
    ) {
      return 0;
    }
    return parseFloat((cost * (1 + markupPercent / 100)).toFixed(2));
  },

  // === BREAK EVEN ANALYSIS ===
  // Calculate contribution margin per unit
  calculateContributionMargin(
    sellingPrice: number,
    variableCost: number,
  ): number {
    if (
      !this.validateNumber(sellingPrice, "Selling Price") ||
      !this.validateNumber(variableCost, "Variable Cost")
    ) {
      return 0;
    }
    return parseFloat((sellingPrice - variableCost).toFixed(2));
  },

  // Calculate Break Even Point (BEP) in units
  calculateBEP(
    fixedCost: number,
    sellingPrice: number,
    variableCost: number,
  ): number {
    if (
      !this.validateNumber(fixedCost, "Fixed Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price") ||
      !this.validateNumber(variableCost, "Variable Cost")
    ) {
      return 0;
    }

    const contributionMargin = sellingPrice - variableCost;
    if (contributionMargin <= 0) {
      return Infinity; // Tidak akan mencapai BEP jika contribution margin <= 0
    }
    return Math.ceil(fixedCost / contributionMargin);
  },

  // Calculate BEP in revenue
  calculateBEPRevenue(
    fixedCost: number,
    sellingPrice: number,
    variableCost: number,
  ): number {
    const bepUnits = this.calculateBEP(fixedCost, sellingPrice, variableCost);
    if (bepUnits === Infinity || bepUnits === 0) return 0;
    return parseFloat((bepUnits * sellingPrice).toFixed(2));
  },

  // Calculate margin of safety
  calculateMarginOfSafety(currentSales: number, bepUnits: number): number {
    if (
      !this.validateNumber(currentSales, "Current Sales") ||
      !this.validateNumber(bepUnits, "BEP Units")
    ) {
      return 0;
    }
    if (bepUnits === 0) return 100;
    if (currentSales <= bepUnits) return 0;
    return parseFloat(
      (((currentSales - bepUnits) / currentSales) * 100).toFixed(2),
    );
  },

  // === TARGET PROFIT ANALYSIS ===
  // Calculate required sales to reach target profit
  calculateRequiredSales(
    fixedCost: number,
    variableCost: number,
    sellingPrice: number,
    targetProfit: number,
  ): number {
    if (
      !this.validateNumber(fixedCost, "Fixed Cost") ||
      !this.validateNumber(variableCost, "Variable Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price") ||
      !this.validateNumber(targetProfit, "Target Profit")
    ) {
      return 0;
    }

    const contributionMargin = sellingPrice - variableCost;
    if (contributionMargin <= 0) {
      return Infinity; // Tidak akan mencapai target profit
    }
    return Math.ceil((fixedCost + targetProfit) / contributionMargin);
  },

  // Calculate required revenue for target profit
  calculateRequiredRevenue(
    fixedCost: number,
    variableCost: number,
    sellingPrice: number,
    targetProfit: number,
  ): number {
    const requiredUnits = this.calculateRequiredSales(
      fixedCost,
      variableCost,
      sellingPrice,
      targetProfit,
    );
    if (requiredUnits === Infinity || requiredUnits === 0) return 0;
    return parseFloat((requiredUnits * sellingPrice).toFixed(2));
  },

  // === SALES & PROFIT ANALYSIS ===
  // Calculate total profit from sales
  calculateTotalProfit(sales: SaleRecord[], products: Product[]): number {
    if (!sales || !products || sales.length === 0 || products.length === 0) {
      return 0;
    }

    let totalProfit = 0;

    sales.forEach((sale) => {
      const product = products.find((p) => p.id === sale.productId);
      if (product && this.validateNumber(sale.quantity, "Quantity")) {
        const profitPerUnit = product.sellingPrice - product.costPerUnit;
        totalProfit += profitPerUnit * sale.quantity;
      }
    });

    return parseFloat(totalProfit.toFixed(2));
  },

  // Calculate total revenue from sales
  calculateTotalRevenue(sales: SaleRecord[], products: Product[]): number {
    if (!sales || !products || sales.length === 0 || products.length === 0) {
      return 0;
    }

    let totalRevenue = 0;

    sales.forEach((sale) => {
      const product = products.find((p) => p.id === sale.productId);
      if (product && this.validateNumber(sale.quantity, "Quantity")) {
        totalRevenue += product.sellingPrice * sale.quantity;
      }
    });

    return parseFloat(totalRevenue.toFixed(2));
  },

  // Calculate total cost from sales
  calculateTotalCost(sales: SaleRecord[], products: Product[]): number {
    if (!sales || !products || sales.length === 0 || products.length === 0) {
      return 0;
    }

    let totalCost = 0;

    sales.forEach((sale) => {
      const product = products.find((p) => p.id === sale.productId);
      if (product && this.validateNumber(sale.quantity, "Quantity")) {
        totalCost += product.costPerUnit * sale.quantity;
      }
    });

    return parseFloat(totalCost.toFixed(2));
  },

  // Calculate average profit margin from sales
  calculateAverageProfitMargin(
    sales: SaleRecord[],
    products: Product[],
  ): number {
    const totalRevenue = this.calculateTotalRevenue(sales, products);
    const totalProfit = this.calculateTotalProfit(sales, products);

    if (totalRevenue === 0) return 0;
    return parseFloat(((totalProfit / totalRevenue) * 100).toFixed(2));
  },

  // === INVENTORY ANALYSIS ===
  // Calculate total capital invested in inventory
  calculateTotalCapital(products: Product[]): number {
    if (!products || products.length === 0) return 0;

    const total = products.reduce((total, product) => {
      if (
        this.validateNumber(product.costPerUnit, "Cost per Unit") &&
        this.validateNumber(product.targetSales, "Target Sales")
      ) {
        return total + product.costPerUnit * product.targetSales;
      }
      return total;
    }, 0);

    return parseFloat(total.toFixed(2));
  },

  // Calculate inventory turnover ratio
  calculateInventoryTurnover(
    costOfGoodsSold: number,
    averageInventory: number,
  ): number {
    if (
      !this.validateNumber(costOfGoodsSold, "COGS") ||
      !this.validateNumber(averageInventory, "Average Inventory")
    ) {
      return 0;
    }
    if (averageInventory === 0) return Infinity;
    return parseFloat((costOfGoodsSold / averageInventory).toFixed(2));
  },

  // === BUSINESS HEALTH ANALYSIS ===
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
    else if (profitMargin > 30) score += 35;
    else if (profitMargin > 20) score += 25;
    else if (profitMargin > 10) score += 15;
    else if (profitMargin > 0) score += 5;
    else if (profitMargin < 0) score -= 10; // Penalty for negative margin

    // Inventory turnover component (0-30 points)
    if (inventoryTurnover > 12)
      score += 30; // Monthly turnover (optimal)
    else if (inventoryTurnover > 8) score += 25;
    else if (inventoryTurnover > 6) score += 20;
    else if (inventoryTurnover > 4) score += 15;
    else if (inventoryTurnover > 2) score += 10;
    else if (inventoryTurnover > 0) score += 5;
    else if (inventoryTurnover === 0) score -= 5; // No turnover

    // Cash flow component (0-20 points)
    if (cashFlowPositive) score += 20;
    else score -= 10; // Negative cash flow penalty

    // Sales trend component (0-10 points)
    if (salesTrend === "up") score += 10;
    else if (salesTrend === "stable") score += 5;
    else if (salesTrend === "down") score -= 5;

    // Clamp score between 0 and 100
    return Math.max(0, Math.min(score, 100));
  },

  // Get health score description
  getHealthScoreDescription(score: number): string {
    if (score >= 90) return "Excellent";
    if (score >= 75) return "Good";
    if (score >= 60) return "Fair";
    if (score >= 40) return "Needs Improvement";
    return "Poor";
  },

  // === SALES TARGET ANALYSIS ===
  // Calculate daily sales target based on monthly target
  calculateDailyTarget(
    monthlyTarget: number,
    daysInMonth: number,
    dayOfMonth: number,
  ): {
    targetToDate: number;
    remainingDays: number;
    dailyRequired: number;
    progressPercent: number;
    onTrack: boolean;
  } {
    if (
      !this.validateNumber(monthlyTarget, "Monthly Target") ||
      !this.validateNumber(daysInMonth, "Days in Month") ||
      !this.validateNumber(dayOfMonth, "Day of Month")
    ) {
      return {
        targetToDate: 0,
        remainingDays: 0,
        dailyRequired: 0,
        progressPercent: 0,
        onTrack: false,
      };
    }

    if (dayOfMonth > daysInMonth || dayOfMonth < 1) {
      return {
        targetToDate: 0,
        remainingDays: daysInMonth,
        dailyRequired: monthlyTarget / daysInMonth,
        progressPercent: 0,
        onTrack: false,
      };
    }

    const targetToDate = (monthlyTarget / daysInMonth) * dayOfMonth;
    const remainingDays = daysInMonth - dayOfMonth;
    const dailyRequired =
      remainingDays > 0 ? (monthlyTarget - targetToDate) / remainingDays : 0;
    const progressPercent = (dayOfMonth / daysInMonth) * 100;
    const onTrack = dailyRequired <= monthlyTarget / daysInMonth;

    return {
      targetToDate: parseFloat(targetToDate.toFixed(2)),
      remainingDays,
      dailyRequired: parseFloat(dailyRequired.toFixed(2)),
      progressPercent: parseFloat(progressPercent.toFixed(2)),
      onTrack,
    };
  },

  // === PRICE SIMULATION ===
  simulatePriceChange(
    currentPrice: number,
    newPrice: number,
    currentSales: number,
    priceElasticity: number = 1.5,
    costPerUnit?: number,
  ): {
    newSales: number;
    revenueChange: number;
    profitChange: number;
    marginChange: number;
    currentRevenue: number;
    newRevenue: number;
    currentProfit: number;
    newProfit: number;
    priceChangePercent: number;
    salesChangePercent: number;
    isProfitable: boolean;
    recommendation: "increase" | "decrease" | "maintain";
  } {
    // Validasi input
    if (
      !this.validateNumber(currentPrice, "Current Price") ||
      !this.validateNumber(newPrice, "New Price") ||
      !this.validateNumber(currentSales, "Current Sales") ||
      !this.validateNumber(priceElasticity, "Price Elasticity")
    ) {
      return getDefaultSimulationResult();
    }

    // Jika costPerUnit tidak diberikan, asumsi 60% dari current price (40% margin)
    const actualCostPerUnit =
      costPerUnit !== undefined &&
      this.validateNumber(costPerUnit, "Cost per Unit")
        ? costPerUnit
        : currentPrice * 0.6;

    // Hitung perubahan
    const priceChangePercent = ((newPrice - currentPrice) / currentPrice) * 100;
    const salesChangePercent = -priceElasticity * (priceChangePercent / 100);

    const newSales = Math.max(0, currentSales * (1 + salesChangePercent));
    const currentRevenue = currentPrice * currentSales;
    const newRevenue = newPrice * newSales;

    const revenueChange =
      currentRevenue > 0
        ? ((newRevenue - currentRevenue) / currentRevenue) * 100
        : newRevenue > 0
          ? 100
          : 0;

    const currentProfit = (currentPrice - actualCostPerUnit) * currentSales;
    const newProfit = (newPrice - actualCostPerUnit) * newSales;

    const profitChange =
      currentProfit !== 0
        ? ((newProfit - currentProfit) / Math.abs(currentProfit)) * 100
        : newProfit > 0
          ? 100
          : newProfit < 0
            ? -100
            : 0;

    const currentMargin =
      currentPrice > 0
        ? ((currentPrice - actualCostPerUnit) / currentPrice) * 100
        : 0;
    const newMargin =
      newPrice > 0 ? ((newPrice - actualCostPerUnit) / newPrice) * 100 : 0;
    const marginChange = newMargin - currentMargin;

    // Analisis rekomendasi
    let recommendation: "increase" | "decrease" | "maintain" = "maintain";
    if (newProfit > currentProfit && revenueChange > 0) {
      recommendation = newPrice > currentPrice ? "increase" : "decrease";
    } else if (newProfit > currentProfit) {
      recommendation = newPrice > currentPrice ? "increase" : "decrease";
    } else if (newProfit < currentProfit) {
      recommendation = "maintain";
    }

    return {
      newSales: Math.round(newSales),
      revenueChange: parseFloat(revenueChange.toFixed(2)),
      profitChange: parseFloat(profitChange.toFixed(2)),
      marginChange: parseFloat(marginChange.toFixed(2)),
      currentRevenue: parseFloat(currentRevenue.toFixed(2)),
      newRevenue: parseFloat(newRevenue.toFixed(2)),
      currentProfit: parseFloat(currentProfit.toFixed(2)),
      newProfit: parseFloat(newProfit.toFixed(2)),
      priceChangePercent: parseFloat(priceChangePercent.toFixed(2)),
      salesChangePercent: parseFloat(salesChangePercent.toFixed(2)),
      isProfitable: newProfit > 0,
      recommendation,
    };
  },

  // === ROI CALCULATION ===
  calculateROI(investment: number, netProfit: number): number {
    if (
      !this.validateNumber(investment, "Investment") ||
      !this.validateNumber(netProfit, "Net Profit")
    ) {
      return 0;
    }
    if (investment === 0) return netProfit > 0 ? Infinity : 0;
    return parseFloat(((netProfit / investment) * 100).toFixed(2));
  },

  // Calculate payback period
  calculatePaybackPeriod(investment: number, monthlyCashFlow: number): number {
    if (
      !this.validateNumber(investment, "Investment") ||
      !this.validateNumber(monthlyCashFlow, "Monthly Cash Flow")
    ) {
      return 0;
    }
    if (monthlyCashFlow <= 0) return Infinity;
    return parseFloat((investment / monthlyCashFlow).toFixed(2));
  },

  // === FINANCIAL RATIOS ===
  calculateGrossProfitMargin(revenue: number, cogs: number): number {
    if (
      !this.validateNumber(revenue, "Revenue") ||
      !this.validateNumber(cogs, "COGS")
    ) {
      return 0;
    }
    if (revenue === 0) return 0;
    return parseFloat((((revenue - cogs) / revenue) * 100).toFixed(2));
  },

  calculateNetProfitMargin(revenue: number, netProfit: number): number {
    if (
      !this.validateNumber(revenue, "Revenue") ||
      !this.validateNumber(netProfit, "Net Profit")
    ) {
      return 0;
    }
    if (revenue === 0) return 0;
    return parseFloat(((netProfit / revenue) * 100).toFixed(2));
  },

  // === FORECASTING ===
  forecastSales(
    currentSales: number,
    growthRatePercent: number,
    periods: number,
  ): number[] {
    if (
      !this.validateNumber(currentSales, "Current Sales") ||
      !this.validateNumber(growthRatePercent, "Growth Rate") ||
      !this.validateNumber(periods, "Periods")
    ) {
      return [];
    }

    const growthRate = growthRatePercent / 100;
    const forecast: number[] = [];

    for (let i = 0; i < periods; i++) {
      const forecasted = currentSales * Math.pow(1 + growthRate, i + 1);
      forecast.push(parseFloat(forecasted.toFixed(2)));
    }

    return forecast;
  },
};
