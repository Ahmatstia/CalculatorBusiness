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

// Fungsi validasi yang lebih ketat
const validateStrict = (value: number, name: string = "Value"): boolean => {
  return !isNaN(value) && isFinite(value) && value >= 0;
};

export const businessCalculations = {
  // === VALIDASI DASAR ===
  validateNumber(value: number, name: string = "Value"): boolean {
    return validateStrict(value, name);
  },

  // === KALKULASI DASAR (SUDAH DIPERBAIKI) ===

  // PERBAIKAN: Calculate margin percentage (profit dari harga jual)
  calculateMargin(cost: number, sellingPrice: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price")
    ) {
      return 0;
    }
    if (sellingPrice === 0) return 0;
    // margin = (harga - modal) / harga * 100%
    const margin = ((sellingPrice - cost) / sellingPrice) * 100;
    return parseFloat(margin.toFixed(2));
  },

  // PERBAIKAN: Calculate markup percentage (profit dari modal)
  calculateMarkup(cost: number, sellingPrice: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price")
    ) {
      return 0;
    }
    if (cost === 0) return sellingPrice > 0 ? Infinity : 0;
    // markup = (harga - modal) / modal * 100%
    const markup = ((sellingPrice - cost) / cost) * 100;
    return parseFloat(markup.toFixed(2));
  },

  // PERBAIKAN: Calculate profit per unit
  calculateProfitPerUnit(cost: number, sellingPrice: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(sellingPrice, "Selling Price")
    ) {
      return 0;
    }
    return parseFloat((sellingPrice - cost).toFixed(2));
  },

  // PERBAIKAN FIXED: Calculate selling price from cost and margin
  calculateSellingPriceFromMargin(cost: number, marginPercent: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(marginPercent, "Margin")
    ) {
      return 0;
    }

    const margin = marginPercent / 100;

    // BUG FIXED: Margin 100% dengan cost = 0
    if (margin >= 1) {
      if (cost === 0) return Infinity; // Harga bisa berapa saja
      return 0; // Tidak mungkin mencapai margin 100%+ dengan modal > 0
    }

    // Margin negatif (harga di bawah modal)
    if (margin < 0) {
      return parseFloat((cost * (1 + margin)).toFixed(2));
    }

    // Rumus: margin = (harga - modal) / harga
    // harga = modal / (1 - margin)
    const sellingPrice = cost / (1 - margin);

    // Validasi hasil
    if (sellingPrice < 0 || !isFinite(sellingPrice)) {
      return 0;
    }

    return parseFloat(sellingPrice.toFixed(2));
  },

  // PERBAIKAN: Calculate selling price from cost and markup
  calculateSellingPriceFromMarkup(cost: number, markupPercent: number): number {
    if (
      !this.validateNumber(cost, "Cost") ||
      !this.validateNumber(markupPercent, "Markup")
    ) {
      return 0;
    }

    const markup = markupPercent / 100;

    // Rumus: markup = (harga - modal) / modal
    // harga = modal × (1 + markup)
    const sellingPrice = cost * (1 + markup);

    // Validasi hasil
    if (sellingPrice < 0 || !isFinite(sellingPrice)) {
      return 0;
    }

    return parseFloat(sellingPrice.toFixed(2));
  },

  // PERBAIKAN: Calculate cost from selling price and margin
  calculateCostFromMargin(sellingPrice: number, marginPercent: number): number {
    if (
      !this.validateNumber(sellingPrice, "Selling Price") ||
      !this.validateNumber(marginPercent, "Margin")
    ) {
      return 0;
    }

    const margin = marginPercent / 100;

    // Validasi: margin tidak boleh 100% atau lebih
    if (margin >= 1) {
      return 0; // Modal harus 0
    }

    // Rumus: margin = (harga - modal) / harga
    // modal = harga × (1 - margin)
    const cost = sellingPrice * (1 - margin);

    return parseFloat(cost.toFixed(2));
  },

  // PERBAIKAN: Calculate cost from selling price and markup
  calculateCostFromMarkup(sellingPrice: number, markupPercent: number): number {
    if (
      !this.validateNumber(sellingPrice, "Selling Price") ||
      !this.validateNumber(markupPercent, "Markup")
    ) {
      return 0;
    }

    const markup = markupPercent / 100;

    // Validasi: markup tidak boleh -100% atau kurang
    if (markup <= -1) {
      return Infinity; // Tidak mungkin
    }

    // Rumus: markup = (harga - modal) / modal
    // modal = harga / (1 + markup)
    const cost = sellingPrice / (1 + markup);

    // Validasi hasil
    if (cost < 0 || !isFinite(cost)) {
      return 0;
    }

    return parseFloat(cost.toFixed(2));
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
  // PERBAIKAN: Calculate required sales to reach target profit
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

    // Rumus: Unit = (Fixed Cost + Target Profit) / Contribution Margin
    const requiredUnits = (fixedCost + targetProfit) / contributionMargin;

    return Math.ceil(Math.max(0, requiredUnits));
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
  // PERBAIKAN: Calculate total profit from sales
  calculateTotalProfit(sales: SaleRecord[], products: Product[]): number {
    if (!sales || !products || sales.length === 0 || products.length === 0) {
      return 0;
    }

    let totalProfit = 0;

    sales.forEach((sale) => {
      const product = products.find((p) => p.id === sale.productId);
      if (product && this.validateNumber(sale.quantity, "Quantity")) {
        const profitPerUnit = this.calculateProfitPerUnit(
          product.costPerUnit,
          product.sellingPrice,
        );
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

  // PERBAIKAN: Calculate average profit margin from sales
  calculateAverageProfitMargin(
    sales: SaleRecord[],
    products: Product[],
  ): number {
    const totalRevenue = this.calculateTotalRevenue(sales, products);
    const totalCost = this.calculateTotalCost(sales, products);

    if (totalRevenue === 0) return 0;

    // margin = (revenue - cost) / revenue * 100%
    const profit = totalRevenue - totalCost;
    const margin = (profit / totalRevenue) * 100;

    return parseFloat(margin.toFixed(2));
  },

  // === INVENTORY ANALYSIS ===
  // PERBAIKAN: Calculate total capital invested in inventory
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
      !this.validateNumber(priceElasticity, "Price Elasticity") ||
      priceElasticity <= 0
    ) {
      return getDefaultSimulationResult();
    }

    // Jika costPerUnit tidak diberikan, asumsi 60% dari current price (40% margin)
    const actualCostPerUnit =
      costPerUnit !== undefined &&
      this.validateNumber(costPerUnit, "Cost per Unit")
        ? costPerUnit
        : currentPrice * 0.6;

    // PERBAIKAN: Hitung perubahan dengan logika yang benar
    const priceChangePercent = ((newPrice - currentPrice) / currentPrice) * 100;

    // Elasticity: % perubahan penjualan = -elasticity × % perubahan harga
    const salesChangePercent = -priceElasticity * (priceChangePercent / 100);

    // Pastikan penjualan baru tidak negatif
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

    // PERBAIKAN: Hitung margin dengan fungsi yang sudah diperbaiki
    const currentMargin = this.calculateMargin(actualCostPerUnit, currentPrice);
    const newMargin = this.calculateMargin(actualCostPerUnit, newPrice);
    const marginChange = newMargin - currentMargin;

    // PERBAIKAN FIXED: Analisis rekomendasi yang lebih akurat
    let recommendation: "increase" | "decrease" | "maintain" = "maintain";

    // LOGIKA PERBAIKAN: Prioritaskan profit tertinggi
    if (newProfit > currentProfit) {
      recommendation = newPrice > currentPrice ? "increase" : "decrease";
    } else if (newProfit === currentProfit) {
      if (newProfit <= 0 && newPrice > actualCostPerUnit) {
        recommendation = "increase";
      } else {
        recommendation = "maintain";
      }
    } else {
      // newProfit < currentProfit
      if (currentProfit > 0) {
        recommendation = "maintain";
      } else {
        recommendation = newPrice > actualCostPerUnit ? "increase" : "decrease";
      }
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

  // === FUNGSI BARU: KONVERSI MARGIN ↔ MARKUP ===
  convertMarginToMarkup(marginPercent: number): number {
    if (!this.validateNumber(marginPercent, "Margin") || marginPercent >= 100) {
      return Infinity;
    }
    if (marginPercent === 0) return 0;

    const margin = marginPercent / 100;
    const markup = margin / (1 - margin);
    return parseFloat((markup * 100).toFixed(2));
  },

  convertMarkupToMargin(markupPercent: number): number {
    if (!this.validateNumber(markupPercent, "Markup")) {
      return 0;
    }
    if (markupPercent === 0) return 0;

    const markup = markupPercent / 100;
    const margin = markup / (1 + markup);
    return parseFloat((margin * 100).toFixed(2));
  },

  // === FUNGSI BARU: VALIDASI BISNIS ===
  validateBusinessLogic(
    cost: number,
    sellingPrice: number,
  ): {
    isValid: boolean;
    warnings: string[];
    suggestions: string[];
  } {
    const warnings: string[] = [];
    const suggestions: string[] = [];

    if (cost <= 0) {
      warnings.push("Modal harus lebih dari 0");
    }

    if (sellingPrice <= 0) {
      warnings.push("Harga jual harus lebih dari 0");
    }

    if (cost > 0 && sellingPrice > 0) {
      if (sellingPrice < cost) {
        warnings.push("Harga jual lebih rendah dari modal (akan rugi)");
        suggestions.push(
          "Naikkan harga jual minimal menjadi Rp " +
            (cost * 1.1).toLocaleString("id-ID"),
        );
      }

      if (sellingPrice > cost * 10) {
        warnings.push(
          "Harga jual lebih dari 10x lipat modal (mungkin terlalu tinggi)",
        );
        suggestions.push("Periksa apakah harga kompetitif di pasar");
      }

      const margin = this.calculateMargin(cost, sellingPrice);
      const markup = this.calculateMarkup(cost, sellingPrice);

      if (margin < 10) {
        warnings.push("Margin kurang dari 10% (profitabilitas rendah)");
        suggestions.push(
          "Pertimbangkan menaikkan harga atau mencari supplier dengan modal lebih murah",
        );
      }

      if (markup > 200) {
        warnings.push(
          "Markup lebih dari 200% (harga mungkin tidak kompetitif)",
        );
        suggestions.push("Tinjau harga pasar untuk produk serupa");
      }
    }

    return {
      isValid: warnings.length === 0,
      warnings,
      suggestions,
    };
  },

  // === FUNGSI KHUSUS UNTUK KALKULATOR MODAL ===
  calculateModalToUnit(
    modalTotal: number,
    hargaJual: number,
    targetPersen: number,
    caraHitung: "dari-modal" | "dari-harga",
    mode: "unit-didapat" | "modal-dibutuhkan",
    unitTarget?: number,
  ): {
    unitDapat?: number;
    modalDibutuhkan?: number;
    modalPerUnit: number;
    harga: number;
    untungPerUnit: number;
    totalUntung: number;
    modalDigunakan?: number;
    sisaModal?: number;
    markupAktual: number;
    marginAktual: number;
  } {
    if (!this.validateNumber(hargaJual, "Harga Jual")) {
      return {
        modalPerUnit: 0,
        harga: hargaJual,
        untungPerUnit: 0,
        totalUntung: 0,
        markupAktual: 0,
        marginAktual: 0,
      };
    }

    let modalPerUnitCalc: number;

    if (caraHitung === "dari-modal") {
      modalPerUnitCalc = this.calculateCostFromMarkup(hargaJual, targetPersen);
    } else {
      modalPerUnitCalc = this.calculateCostFromMargin(hargaJual, targetPersen);
    }

    // PERBAIKAN: Cegah modal per unit terlalu kecil (divisi oleh 0)
    if (modalPerUnitCalc < 0.01) {
      modalPerUnitCalc = 0;
    }

    const untungPerUnit = hargaJual - modalPerUnitCalc;

    if (mode === "unit-didapat") {
      // PERBAIKAN: Batasi unit maksimum dan cegah infinity
      const unitDapat =
        modalPerUnitCalc > 0.01
          ? Math.min(Math.floor(modalTotal / modalPerUnitCalc), 1000000)
          : 0;

      const totalUntung = unitDapat * untungPerUnit;
      const modalDigunakan = unitDapat * modalPerUnitCalc;

      return {
        unitDapat,
        modalPerUnit: modalPerUnitCalc,
        harga: hargaJual,
        untungPerUnit,
        totalUntung,
        modalDigunakan,
        sisaModal: parseFloat((modalTotal - modalDigunakan).toFixed(2)),
        markupAktual:
          caraHitung === "dari-modal"
            ? targetPersen
            : this.calculateMarkup(modalPerUnitCalc, hargaJual),
        marginAktual:
          caraHitung === "dari-harga"
            ? targetPersen
            : this.calculateMargin(modalPerUnitCalc, hargaJual),
      };
    } else {
      if (!unitTarget || unitTarget <= 0) unitTarget = 1;
      const modalDibutuhkan = modalPerUnitCalc * unitTarget;
      const totalUntung = untungPerUnit * unitTarget;

      return {
        modalDibutuhkan,
        modalPerUnit: modalPerUnitCalc,
        harga: hargaJual,
        untungPerUnit,
        totalUntung,
        markupAktual:
          caraHitung === "dari-modal"
            ? targetPersen
            : this.calculateMarkup(modalPerUnitCalc, hargaJual),
        marginAktual:
          caraHitung === "dari-harga"
            ? targetPersen
            : this.calculateMargin(modalPerUnitCalc, hargaJual),
      };
    }
  },

  calculateHargaToModal(
    hargaJual: number,
    targetPersen: number,
    caraHitung: "dari-modal" | "dari-harga",
    modalTersedia?: number,
  ): {
    modalPerUnit: number;
    harga: number;
    untungPerUnit: number;
    unitDapat?: number;
    totalUntung?: number;
    modalDigunakan?: number;
    sisaModal?: number;
    markupAktual: number;
    marginAktual: number;
  } {
    if (!this.validateNumber(hargaJual, "Harga Jual")) {
      return {
        modalPerUnit: 0,
        harga: hargaJual,
        untungPerUnit: 0,
        markupAktual: 0,
        marginAktual: 0,
      };
    }

    let modalPerUnitCalc: number;

    if (caraHitung === "dari-modal") {
      modalPerUnitCalc = this.calculateCostFromMarkup(hargaJual, targetPersen);
    } else {
      modalPerUnitCalc = this.calculateCostFromMargin(hargaJual, targetPersen);
    }

    // PERBAIKAN: Cegah nilai negatif
    if (modalPerUnitCalc < 0) {
      modalPerUnitCalc = 0;
    }

    const untungPerUnit = hargaJual - modalPerUnitCalc;

    const result: any = {
      modalPerUnit: modalPerUnitCalc,
      harga: hargaJual,
      untungPerUnit,
      markupAktual:
        caraHitung === "dari-modal"
          ? targetPersen
          : this.calculateMarkup(modalPerUnitCalc, hargaJual),
      marginAktual:
        caraHitung === "dari-harga"
          ? targetPersen
          : this.calculateMargin(modalPerUnitCalc, hargaJual),
    };

    // Jika ada modal tersedia, hitung unit yang bisa dibeli
    if (modalTersedia && modalTersedia > 0) {
      const unitDapat =
        modalPerUnitCalc > 0.01
          ? Math.min(Math.floor(modalTersedia / modalPerUnitCalc), 1000000)
          : 0;

      result.unitDapat = unitDapat;
      result.totalUntung = unitDapat * untungPerUnit;
      result.modalDigunakan = unitDapat * modalPerUnitCalc;
      result.sisaModal = parseFloat(
        (modalTersedia - (result.modalDigunakan || 0)).toFixed(2),
      );
    }

    return result;
  },

  // PERBAIKAN FIXED: Fungsi cek untung dengan penanganan division by zero
  calculateCekUntung(
    modalInput: { total?: number; perUnit?: number },
    hargaJual: number,
    unit: number,
  ): {
    modalPerUnit: number;
    totalModal: number;
    harga: number;
    untungPerUnit: number;
    totalUntung: number;
    persenDariModal: number;
    persenDariHarga: number;
    status: "untung" | "rugi";
    levelUntung: "SEDIKIT" | "SEDANG" | "BESAR";
  } {
    let modalPerUnitCalc: number;
    let totalModal: number;

    if (modalInput.total && modalInput.total > 0) {
      modalPerUnitCalc = modalInput.total / unit;
      totalModal = modalInput.total;
    } else if (modalInput.perUnit && modalInput.perUnit > 0) {
      modalPerUnitCalc = modalInput.perUnit;
      totalModal = modalInput.perUnit * unit;
    } else {
      return {
        modalPerUnit: 0,
        totalModal: 0,
        harga: hargaJual,
        untungPerUnit: 0,
        totalUntung: 0,
        persenDariModal: 0,
        persenDariHarga: 0,
        status: "rugi",
        levelUntung: "SEDIKIT",
      };
    }

    const untungPerUnit = hargaJual - modalPerUnitCalc;
    const totalUntung = untungPerUnit * unit;

    // PERBAIKAN: Cegah division by zero
    const persenDariModal =
      modalPerUnitCalc !== 0
        ? (untungPerUnit / modalPerUnitCalc) * 100
        : untungPerUnit > 0
          ? Infinity
          : 0;

    const persenDariHarga =
      hargaJual !== 0 ? (untungPerUnit / hargaJual) * 100 : 0;

    let levelUntung: "SEDIKIT" | "SEDANG" | "BESAR" = "SEDIKIT";
    if (Math.abs(persenDariModal) >= 50) {
      levelUntung = "BESAR";
    } else if (Math.abs(persenDariModal) >= 20) {
      levelUntung = "SEDANG";
    }

    return {
      modalPerUnit: modalPerUnitCalc,
      totalModal,
      harga: hargaJual,
      untungPerUnit,
      totalUntung,
      persenDariModal: parseFloat(persenDariModal.toFixed(2)),
      persenDariHarga: parseFloat(persenDariHarga.toFixed(2)),
      status: untungPerUnit > 0 ? "untung" : "rugi",
      levelUntung,
    };
  },

  calculateAnalisisHarga(
    modalInput: { total?: number; perUnit?: number },
    unit: number,
    targetPersen: number,
    caraHitung: "dari-modal" | "dari-harga",
  ): {
    modalPerUnit: number;
    totalModal: number;
    hargaRekomendasi: number;
    untungPerUnit: number;
    totalUntung: number;
    marginAktual: number;
    markupAktual: number;
  } {
    let modalPerUnitCalc: number;
    let totalModal: number;

    if (modalInput.total && modalInput.total > 0) {
      modalPerUnitCalc = modalInput.total / unit;
      totalModal = modalInput.total;
    } else if (modalInput.perUnit && modalInput.perUnit > 0) {
      modalPerUnitCalc = modalInput.perUnit;
      totalModal = modalInput.perUnit * unit;
    } else {
      return {
        modalPerUnit: 0,
        totalModal: 0,
        hargaRekomendasi: 0,
        untungPerUnit: 0,
        totalUntung: 0,
        marginAktual: 0,
        markupAktual: 0,
      };
    }

    let hargaRekomendasi: number;

    if (caraHitung === "dari-modal") {
      hargaRekomendasi = this.calculateSellingPriceFromMarkup(
        modalPerUnitCalc,
        targetPersen,
      );
    } else {
      hargaRekomendasi = this.calculateSellingPriceFromMargin(
        modalPerUnitCalc,
        targetPersen,
      );
    }

    // PERBAIKAN: Validasi harga rekomendasi
    if (!this.validateNumber(hargaRekomendasi) || hargaRekomendasi <= 0) {
      hargaRekomendasi = modalPerUnitCalc * 1.1; // Default 10% markup
    }

    const untungPerUnit = hargaRekomendasi - modalPerUnitCalc;
    const totalUntung = untungPerUnit * unit;

    return {
      modalPerUnit: modalPerUnitCalc,
      totalModal,
      hargaRekomendasi: parseFloat(hargaRekomendasi.toFixed(2)),
      untungPerUnit: parseFloat(untungPerUnit.toFixed(2)),
      totalUntung: parseFloat(totalUntung.toFixed(2)),
      marginAktual: this.calculateMargin(modalPerUnitCalc, hargaRekomendasi),
      markupAktual: this.calculateMarkup(modalPerUnitCalc, hargaRekomendasi),
    };
  },

  // === FUNGSI VALIDASI UNTUK KALKULATOR ===
  validateCalculatorInputs(
    mode: "modal-to-unit" | "harga-to-modal" | "cek-untung" | "analisis",
    inputs: any,
    modalToUnitMode?: "unit-didapat" | "modal-dibutuhkan",
  ): { isValid: boolean; message?: string } {
    // Helper untuk parse angka
    const parseNumber = (str: string | undefined): number => {
      if (!str) return 0;
      const clean = str.replace(/\./g, "");
      return parseFloat(clean) || 0;
    };

    if (mode === "modal-to-unit") {
      if (modalToUnitMode === "unit-didapat") {
        const modalTotal = parseNumber(inputs.modalTotal);
        if (modalTotal <= 0) {
          return { isValid: false, message: "Modal total harus lebih dari 0" };
        }
      } else {
        const unit = parseInt(inputs.unit) || 0;
        if (unit <= 0) {
          return { isValid: false, message: "Jumlah unit harus lebih dari 0" };
        }
      }
      const hargaJual = parseNumber(inputs.hargaJual);
      if (hargaJual <= 0) {
        return { isValid: false, message: "Harga jual harus lebih dari 0" };
      }
    } else if (mode === "harga-to-modal") {
      const hargaJual = parseNumber(inputs.hargaJual);
      if (hargaJual <= 0) {
        return { isValid: false, message: "Harga jual harus lebih dari 0" };
      }
    } else if (mode === "cek-untung") {
      const modalTotal = parseNumber(inputs.modalTotal);
      const modalPerUnit = parseNumber(inputs.modalPerUnit);
      const hargaJual = parseNumber(inputs.hargaJual);
      const unit = parseInt(inputs.unit) || 0;

      if (!modalTotal && !modalPerUnit) {
        return {
          isValid: false,
          message: "Isi salah satu: Modal Total atau Modal per Unit",
        };
      }
      if (hargaJual <= 0) {
        return { isValid: false, message: "Harga jual harus lebih dari 0" };
      }
      if (unit <= 0) {
        return { isValid: false, message: "Unit harus lebih dari 0" };
      }
    } else if (mode === "analisis") {
      const modalTotal = parseNumber(inputs.modalTotal);
      const modalPerUnit = parseNumber(inputs.modalPerUnit);
      const unit = parseInt(inputs.unit) || 0;

      if (!modalTotal && !modalPerUnit) {
        return {
          isValid: false,
          message: "Isi salah satu: Modal Total atau Modal per Unit",
        };
      }
      if (unit <= 0) {
        return { isValid: false, message: "Unit harus lebih dari 0" };
      }
    }

    return { isValid: true };
  },
};
