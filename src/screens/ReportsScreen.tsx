import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Dimensions,
  Alert,
} from "react-native";
import { Card, SegmentedButtons, Button, DataTable } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import {
  VictoryLine,
  VictoryChart,
  VictoryTheme,
  VictoryAxis,
  VictoryTooltip,
  VictoryVoronoiContainer,
  VictoryPie,
} from "victory-native";

import { tw } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product, SaleRecord } from "../types";

const { width } = Dimensions.get("window");

// Interface untuk chart data
interface ChartDataPoint {
  date: string;
  value: number;
}

// Interface untuk category data
interface CategoryData {
  category: string;
  sales: number;
}

export default function ReportsScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [timeRange, setTimeRange] = useState<"week" | "month" | "year">(
    "month",
  );
  const [chartType, setChartType] = useState<"revenue" | "profit" | "units">(
    "revenue",
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [productsData, salesData] = await Promise.all([
      storage.getProducts(),
      storage.getSales(),
    ]);
    setProducts(productsData);
    setSales(salesData);
  };

  const getSalesData = () => {
    const now = new Date();
    let startDate = new Date();

    switch (timeRange) {
      case "week":
        startDate.setDate(now.getDate() - 7);
        break;
      case "month":
        startDate.setMonth(now.getMonth() - 1);
        break;
      case "year":
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    return sales.filter((sale) => {
      const saleDate = new Date(sale.date);
      return saleDate >= startDate && saleDate <= now;
    });
  };

  const getChartData = (): ChartDataPoint[] => {
    const filteredSales = getSalesData();
    const salesByDate: { [key: string]: number } = {};

    filteredSales.forEach((sale) => {
      const date = new Date(sale.date).toLocaleDateString("id-ID", {
        month: "short",
        day: "numeric",
      });

      const product = products.find((p) => p.id === sale.productId);
      if (product) {
        if (!salesByDate[date]) salesByDate[date] = 0;

        switch (chartType) {
          case "revenue":
            salesByDate[date] += product.sellingPrice * sale.quantity;
            break;
          case "profit":
            salesByDate[date] +=
              (product.sellingPrice - product.costPerUnit) * sale.quantity;
            break;
          case "units":
            salesByDate[date] += sale.quantity;
            break;
        }
      }
    });

    return Object.entries(salesByDate)
      .map(([date, value]) => ({ date, value }))
      .sort((a, b) => {
        // Parse tanggal untuk sorting
        try {
          const dateA = new Date(a.date.split(" ").reverse().join(" "));
          const dateB = new Date(b.date.split(" ").reverse().join(" "));
          return dateA.getTime() - dateB.getTime();
        } catch {
          return 0;
        }
      });
  };

  const getCategoryData = (): CategoryData[] => {
    const categories = [
      ...Array.from(new Set(products.map((p) => p.category))),
    ];

    return categories.map((category) => {
      const categoryProducts = products.filter((p) => p.category === category);
      const categoryProductIds = categoryProducts.map((p) => p.id);
      const categorySales = getSalesData().filter((s) =>
        categoryProductIds.includes(s.productId),
      ).length;

      return {
        category: String(category),
        sales: categorySales,
      };
    });
  };

  const calculateSummary = () => {
    const filteredSales = getSalesData();

    const totalRevenue = businessCalculations.calculateTotalRevenue(
      filteredSales,
      products,
    );
    const totalProfit = businessCalculations.calculateTotalProfit(
      filteredSales,
      products,
    );
    const totalUnits = filteredSales.reduce(
      (sum, sale) => sum + sale.quantity,
      0,
    );

    const avgProfitMargin =
      products.length > 0
        ? products.reduce((sum, p) => sum + p.margin, 0) / products.length
        : 0;

    const bestProduct =
      products.length > 0
        ? products.reduce((best, current) =>
            current.margin > best.margin ? current : best,
          )
        : null;

    return {
      totalRevenue,
      totalProfit,
      totalUnits,
      avgProfitMargin,
      bestProduct,
    };
  };

  const summary = calculateSummary();
  const chartData = getChartData();
  const categoryData = getCategoryData();

  const exportData = () => {
    const data = {
      products,
      sales: getSalesData(),
      summary,
      generatedAt: new Date().toISOString(),
    };

    Alert.alert("Export Data", "Data berhasil disiapkan untuk export", [
      { text: "Batal", style: "cancel" },
      {
        text: "Simpan",
        onPress: () => {
          // In a real app, you would save this to a file
          console.log("Exporting data:", data);
        },
      },
    ]);
  };

  // Ambil warna dari tw config dengan fallback (versi sederhana)
  const getColor = (colorName: string) => {
    switch (colorName) {
      case "rachel-purple":
        return "#7B61FF";
      case "rachel-peach":
        return "#FF9E7D";
      case "rachel-green":
        return "#4CD964";
      case "rachel-blue":
        return "#5AC8FA";
      case "rachel-orange":
        return "#FF9500";
      case "rachel-yellow":
        return "#FFCC00";
      case "rachel-pink":
        return "#FF2D55";
      default:
        return "#7B61FF";
    }
  };

  // Data untuk VictoryPie dengan nilai default yang aman
  const safeCategoryData = categoryData.map((item) => ({
    ...item,
    category: String(item.category || "other"),
  }));

  // VictoryPie color scale dengan fallback
  const pieColorScale = [
    getColor("rachel-purple"),
    getColor("rachel-peach"),
    getColor("rachel-green"),
    getColor("rachel-blue"),
    getColor("rachel-orange"),
  ];

  return (
    <ScrollView style={tw`flex-1 bg-gray-50`}>
      <View style={tw`p-4`}>
        <Text style={tw`text-2xl font-bold text-rachel-purple mb-6`}>
          Reports & Analytics
        </Text>

        {/* Time Range Selector */}
        <Card style={tw`mb-4`}>
          <Card.Content>
            <SegmentedButtons
              value={timeRange}
              onValueChange={(value) =>
                setTimeRange(value as "week" | "month" | "year")
              }
              buttons={[
                { value: "week", label: "7 Hari" },
                { value: "month", label: "30 Hari" },
                { value: "year", label: "1 Tahun" },
              ]}
            />
          </Card.Content>
        </Card>

        {/* Summary Cards */}
        <View style={tw`flex-row flex-wrap justify-between mb-4`}>
          <Card style={tw`mb-3 w-[48%]`}>
            <Card.Content style={tw`items-center`}>
              <Text style={tw`text-2xl font-bold text-rachel-purple`}>
                Rp {summary.totalRevenue.toLocaleString("id-ID")}
              </Text>
              <Text style={tw`text-gray-500`}>Total Revenue</Text>
            </Card.Content>
          </Card>

          <Card style={tw`mb-3 w-[48%]`}>
            <Card.Content style={tw`items-center`}>
              <Text style={tw`text-2xl font-bold text-rachel-green`}>
                Rp {summary.totalProfit.toLocaleString("id-ID")}
              </Text>
              <Text style={tw`text-gray-500`}>Total Profit</Text>
            </Card.Content>
          </Card>

          <Card style={tw`w-[48%]`}>
            <Card.Content style={tw`items-center`}>
              <Text style={tw`text-2xl font-bold text-rachel-blue`}>
                {summary.totalUnits}
              </Text>
              <Text style={tw`text-gray-500`}>Units Sold</Text>
            </Card.Content>
          </Card>

          <Card style={tw`w-[48%]`}>
            <Card.Content style={tw`items-center`}>
              <Text style={tw`text-2xl font-bold text-rachel-orange`}>
                {summary.avgProfitMargin.toFixed(1)}%
              </Text>
              <Text style={tw`text-gray-500`}>Avg Margin</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Chart Type Selector */}
        <Card style={tw`mb-4`}>
          <Card.Content>
            <SegmentedButtons
              value={chartType}
              onValueChange={(value) =>
                setChartType(value as "revenue" | "profit" | "units")
              }
              buttons={[
                { value: "revenue", label: "Revenue" },
                { value: "profit", label: "Profit" },
                { value: "units", label: "Units" },
              ]}
            />
          </Card.Content>
        </Card>

        {/* Main Chart */}
        <Card style={tw`mb-4`}>
          <Card.Content>
            <Text style={tw`font-bold mb-4 text-lg`}>
              Sales Trend -{" "}
              {timeRange === "week"
                ? "7 Hari"
                : timeRange === "month"
                  ? "30 Hari"
                  : "1 Tahun"}
            </Text>

            {chartData.length > 0 ? (
              <VictoryChart
                theme={VictoryTheme.material}
                width={Math.min(width - 40, 350)}
                height={250}
                containerComponent={
                  <VictoryVoronoiContainer
                    voronoiDimension="x"
                    labels={({ datum }) => {
                      const value =
                        typeof datum.value === "number" ? datum.value : 0;
                      return `${datum.date}: Rp ${value.toLocaleString("id-ID")}`;
                    }}
                    labelComponent={
                      <VictoryTooltip
                        cornerRadius={5}
                        flyoutStyle={{ fill: "white" }}
                      />
                    }
                  />
                }
              >
                <VictoryAxis
                  style={{
                    axis: { stroke: "#ccc" },
                    tickLabels: { fontSize: 10, padding: 5, angle: -45 },
                  }}
                />
                <VictoryAxis
                  dependentAxis
                  style={{
                    axis: { stroke: "#ccc" },
                    tickLabels: { fontSize: 10 },
                  }}
                  tickFormat={(t) => `Rp ${(Number(t) / 1000).toFixed(0)}k`}
                />
                <VictoryLine
                  data={chartData}
                  x="date"
                  y="value"
                  style={{
                    data: {
                      stroke: getColor("rachel-purple"),
                      strokeWidth: 3,
                    },
                  }}
                  interpolation="natural"
                />
              </VictoryChart>
            ) : (
              <View style={tw`h-40 justify-center items-center`}>
                <Icon name="chart-line" size={48} color="#ccc" />
                <Text style={tw`text-gray-500 mt-2`}>
                  No data available for selected period
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Category Distribution */}
        <Card style={tw`mb-4`}>
          <Card.Content>
            <Text style={tw`font-bold mb-4 text-lg`}>Sales by Category</Text>

            {safeCategoryData.length > 0 ? (
              <View style={tw`flex-row justify-center`}>
                <VictoryPie
                  data={safeCategoryData}
                  x="category"
                  y="sales"
                  width={250}
                  height={250}
                  colorScale={pieColorScale}
                  labels={({ datum }) => {
                    const category = String(datum.category || "other");
                    const sales = Number(datum.sales || 0);
                    return `${category}: ${sales}`;
                  }}
                  labelRadius={({ innerRadius }) => {
                    const inner = Number(innerRadius || 0);
                    return inner + 50;
                  }}
                />
              </View>
            ) : (
              <Text style={tw`text-gray-500 text-center`}>
                No category data available
              </Text>
            )}
          </Card.Content>
        </Card>

        {/* Product Performance Table */}
        <Card style={tw`mb-4`}>
          <Card.Content>
            <Text style={tw`font-bold mb-4 text-lg`}>Product Performance</Text>

            <DataTable>
              <DataTable.Header>
                <DataTable.Title>Product</DataTable.Title>
                <DataTable.Title numeric>Margin</DataTable.Title>
                <DataTable.Title numeric>Sold</DataTable.Title>
                <DataTable.Title numeric>Revenue</DataTable.Title>
              </DataTable.Header>

              {products.slice(0, 5).map((product) => {
                const productSales = sales.filter(
                  (s) => s.productId === product.id,
                );
                const unitsSold = productSales.reduce(
                  (sum, s) => sum + s.quantity,
                  0,
                );
                const revenue = unitsSold * product.sellingPrice;

                return (
                  <DataTable.Row key={product.id}>
                    <DataTable.Cell>
                      <Text style={tw`font-medium`}>
                        {product.name.length > 15
                          ? product.name.substring(0, 15) + "..."
                          : product.name}
                      </Text>
                    </DataTable.Cell>
                    <DataTable.Cell numeric>
                      <Text
                        style={tw.style(
                          product.margin >= 50
                            ? "text-rachel-green"
                            : product.margin >= 30
                              ? "text-rachel-yellow"
                              : "text-rachel-pink",
                        )}
                      >
                        {product.margin.toFixed(1)}%
                      </Text>
                    </DataTable.Cell>
                    <DataTable.Cell numeric>
                      <Text>{unitsSold}</Text>
                    </DataTable.Cell>
                    <DataTable.Cell numeric>
                      <Text style={tw`font-bold`}>
                        Rp {revenue.toLocaleString("id-ID")}
                      </Text>
                    </DataTable.Cell>
                  </DataTable.Row>
                );
              })}
            </DataTable>
          </Card.Content>
        </Card>

        {/* Export Button */}
        <Button
          mode="outlined"
          onPress={exportData}
          style={tw`mb-8`}
          icon={() => <Icon name="export" size={20} />}
        >
          Export Data
        </Button>
      </View>
    </ScrollView>
  );
}
