import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Dimensions,
  Alert,
  SafeAreaView,
  Animated,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import {
  VictoryLine,
  VictoryChart,
  VictoryTheme,
  VictoryAxis,
  VictoryPie,
} from "victory-native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";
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
  color: string;
}

export default function ReportsScreen({ navigation }: any) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [timeRange, setTimeRange] = useState<"week" | "month" | "year">(
    "month",
  );
  const [chartType, setChartType] = useState<"revenue" | "profit" | "units">(
    "revenue",
  );
  const [activeTab, setActiveTab] = useState<
    "overview" | "products" | "trends"
  >("overview");
  const [isLoading, setIsLoading] = useState(true);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [productsData, salesData] = await Promise.all([
        storage.getProducts(),
        storage.getSales(),
      ]);
      setProducts(productsData);
      setSales(salesData);

      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    } catch (error) {
      Alert.alert("Error", "Gagal memuat data laporan");
    } finally {
      setIsLoading(false);
    }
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

    const colors = [
      tw.color("violet-500")!,
      tw.color("primary-500")!,
      tw.color("blue-500")!,
      tw.color("success-500")!,
      tw.color("warning-500")!,
      tw.color("orange-500")!,
      tw.color("cyan-500")!,
      tw.color("danger-500")!,
    ];

    return categories.map((category, index) => {
      const categoryProducts = products.filter((p) => p.category === category);
      const categoryProductIds = categoryProducts.map((p) => p.id);
      const categorySales = getSalesData().filter((s) =>
        categoryProductIds.includes(s.productId),
      ).length;

      return {
        category: String(category),
        sales: categorySales,
        color: colors[index % colors.length],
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
    const totalProducts = products.length;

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
      totalProducts,
      avgProfitMargin,
      bestProduct,
    };
  };

  const summary = calculateSummary();
  const chartData = getChartData();
  const categoryData = getCategoryData();

  const formatCurrency = (amount: number) => {
    return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
  };

  const formatCompactCurrency = (amount: number) => {
    if (amount >= 1000000) {
      return `Rp ${(amount / 1000000).toFixed(1)}jt`;
    } else if (amount >= 1000) {
      return `Rp ${Math.round(amount / 1000)}rb`;
    }
    return `Rp ${Math.round(amount)}`;
  };

  const handleTabPress = (tab: "overview" | "products" | "trends") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(tab);
  };

  const handleTimeRangeChange = (range: "week" | "month" | "year") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeRange(range);
  };

  const handleChartTypeChange = (type: "revenue" | "profit" | "units") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setChartType(type);
  };

  const exportData = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const data = {
      products,
      sales: getSalesData(),
      summary,
      generatedAt: new Date().toISOString(),
    };

    Alert.alert("Export Data", "Data laporan siap untuk disimpan", [
      { text: "Batal", style: "cancel" },
      {
        text: "Simpan",
        onPress: () => {
          console.log("Exporting data:", data);
          Alert.alert("Success", "Data berhasil dieksport");
        },
      },
    ]);
  };

  const refreshData = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadData();
  };

  // Fungsi untuk mendapatkan target sales yang sudah dicapai
  const getSalesProgress = (product: Product) => {
    const productSales = sales.filter((s) => s.productId === product.id);
    const unitsSold = productSales.reduce(
      (sum, sale) => sum + sale.quantity,
      0,
    );
    const progress =
      product.targetSales > 0 ? (unitsSold / product.targetSales) * 100 : 0;

    return {
      unitsSold,
      progress: Math.min(progress, 100),
      target: product.targetSales,
    };
  };

  // Get correct icon for category
  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      food: "food",
      drink: "cup-water",
      dessert: "cupcake",
      snack: "popcorn",
      bread: "bread-slice",
      coffee: "coffee",
      cake: "cake",
      tea: "tea",
      juice: "bottle-soda",
      milk: "cup",
      water: "water",
      default: "tag-outline",
    };
    return icons[category.toLowerCase()] || icons.default;
  };

  // === RENDER FUNCTIONS ===
  const renderOverviewTab = () => (
    <Animated.View
      style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
    >
      {/* Summary Cards Grid */}
      <View style={tw`flex-row flex-wrap -mx-2 mb-6`}>
        {[
          {
            id: "revenue",
            title: "Total Revenue",
            value: formatCompactCurrency(summary.totalRevenue),
            subtitle: "Lifetime",
            icon: "cash",
            iconBg: "bg-violet-100",
            iconColor: "text-violet-600",
            valueSize: "text-sm",
          },
          {
            id: "profit",
            title: "Total Profit",
            value: formatCompactCurrency(summary.totalProfit),
            subtitle: "Net income",
            icon: "trending-up",
            iconBg: "bg-emerald-100",
            iconColor: "text-emerald-600",
            valueSize: "text-sm",
          },
          {
            id: "units",
            title: "Units Sold",
            value: summary.totalUnits.toLocaleString(),
            subtitle: "This period",
            icon: "package-variant",
            iconBg: "bg-blue-100",
            iconColor: "text-blue-600",
            valueSize: "text-sm",
          },
          {
            id: "margin",
            title: "Avg Margin",
            value: `${summary.avgProfitMargin.toFixed(1)}%`,
            subtitle: "Across products",
            icon: "percent",
            iconBg: "bg-amber-100",
            iconColor: "text-amber-600",
            valueSize: "text-sm",
          },
        ].map((card) => (
          <View key={card.id} style={tw`w-1/2 px-2 mb-4`}>
            <View
              style={[
                tw`bg-white rounded-2xl p-4 border border-gray-100`,
                shadowStyles.medium,
              ]}
            >
              {/* Header dengan icon */}
              <View style={tw`flex-row items-center mb-3`}>
                <View
                  style={tw`${card.iconBg} w-8 h-8 rounded-xl items-center justify-center mr-3`}
                >
                  <Icon
                    name={card.icon}
                    size={18}
                    color={tw.color(
                      card.iconColor === "text-violet-600"
                        ? "violet-600"
                        : card.iconColor === "text-emerald-600"
                          ? "emerald-600"
                          : card.iconColor === "text-blue-600"
                            ? "blue-600"
                            : "amber-600",
                    )}
                  />
                </View>
                <Text style={tw`text-sm font-semibold text-gray-700`}>
                  {card.title}
                </Text>
              </View>

              {/* Value */}
              <Text style={tw`${card.valueSize} font-bold text-gray-800 mb-1`}>
                {card.value}
              </Text>

              {/* Subtitle */}
              <Text style={tw`text-xs text-gray-500`}>{card.subtitle}</Text>

              {/* Progress Bar khusus untuk margin */}
              {card.id === "margin" && (
                <View style={tw`mt-3`}>
                  <View
                    style={tw`h-1.5 bg-gray-200 rounded-full overflow-hidden`}
                  >
                    <View
                      style={[
                        tw`h-full rounded-full`,
                        {
                          width: `${Math.min(summary.avgProfitMargin, 100)}%`,
                          backgroundColor: tw.color("emerald-500"),
                        },
                      ]}
                    />
                  </View>
                  <View style={tw`flex-row justify-between mt-1`}>
                    <Text style={tw`text-xs text-gray-400`}>0%</Text>
                    <Text style={tw`text-xs text-gray-400`}>Target: 50%</Text>
                    <Text style={tw`text-xs text-gray-400`}>100%</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Category Distribution */}
      <View
        style={[
          tw`rounded-2xl bg-white p-5`,
          shadowStyles.medium,
          tw`border border-gray-100`,
        ]}
      >
        <View style={tw`flex-row justify-between items-center mb-4`}>
          <Text style={tw`text-lg font-semibold text-gray-800`}>
            Sales by Category
          </Text>
          <TouchableOpacity
            onPress={refreshData}
            style={tw`w-8 h-8 rounded-full items-center justify-center bg-gray-100`}
          >
            <Icon name="refresh" size={16} color={tw.color("gray-600")} />
          </TouchableOpacity>
        </View>

        {categoryData.length > 0 ? (
          <View style={tw`items-center`}>
            <VictoryPie
              data={categoryData}
              x="category"
              y="sales"
              width={200}
              height={200}
              colorScale={categoryData.map((item) => item.color)}
              innerRadius={50}
              labels={() => ""}
              padAngle={2}
              animate={{
                duration: 500,
                easing: "cubicInOut",
              }}
            />
            <View style={tw`mt-6 w-full`}>
              {categoryData.map((item, index) => (
                <View
                  key={index}
                  style={tw`flex-row items-center justify-between mb-3 p-3 bg-gray-50 rounded-xl`}
                >
                  <View style={tw`flex-row items-center flex-1`}>
                    <View
                      style={[
                        tw`w-3 h-3 rounded-full mr-3`,
                        { backgroundColor: item.color },
                      ]}
                    />
                    <View style={tw`flex-row items-center`}>
                      <Icon
                        name={getCategoryIcon(item.category)}
                        size={16}
                        color={tw.color("gray-500")}
                        style={tw`mr-2`}
                      />
                      <Text style={tw`text-sm font-medium text-gray-700`}>
                        {item.category}
                      </Text>
                    </View>
                  </View>
                  <View style={tw`flex-row items-center`}>
                    <Text style={tw`text-sm font-bold text-gray-800 mr-2`}>
                      {item.sales}
                    </Text>
                    <Text style={tw`text-xs text-gray-500`}>sales</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={tw`h-40 justify-center items-center`}>
            <View
              style={tw`w-24 h-24 rounded-full bg-primary-50 items-center justify-center mb-4`}
            >
              <Icon
                name="pie-chart-outline"
                size={40}
                color={tw.color("primary-500")}
              />
            </View>
            <Text style={tw`text-gray-500`}>Tidak ada data kategori</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );

  const renderProductsTab = () => (
    <Animated.View
      style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
    >
      <View
        style={[
          tw`rounded-2xl bg-white p-5`,
          shadowStyles.medium,
          tw`border border-gray-100`,
        ]}
      >
        <View style={tw`flex-row justify-between items-center mb-5`}>
          <Text style={tw`text-lg font-semibold text-gray-800`}>
            Product Performance
          </Text>
          <Text style={tw`text-sm text-gray-500`}>
            {products.length} produk
          </Text>
        </View>

        {products.length > 0 ? (
          products.map((product) => {
            const productSales = sales.filter(
              (s) => s.productId === product.id,
            );
            const unitsSold = productSales.reduce(
              (sum, s) => sum + s.quantity,
              0,
            );
            const revenue = unitsSold * product.sellingPrice;
            const salesProgress = getSalesProgress(product);

            return (
              <TouchableOpacity
                key={product.id}
                style={[
                  tw`flex-row items-center p-4 rounded-2xl mb-3`,
                  shadowStyles.soft,
                  tw`bg-white border border-gray-100`,
                ]}
              >
                <View
                  style={tw`w-12 h-12 rounded-xl bg-primary-50 justify-center items-center mr-4`}
                >
                  <Icon
                    name={getCategoryIcon(product.category)}
                    size={22}
                    color={tw.color("primary-500")}
                  />
                </View>

                <View style={tw`flex-1`}>
                  <Text style={tw`font-semibold text-gray-800 mb-1`}>
                    {product.name}
                  </Text>
                  <View style={tw`flex-row items-center mb-2`}>
                    <View style={tw`flex-row items-center mr-3`}>
                      <Icon name="tag" size={14} color={tw.color("gray-500")} />
                      <Text style={tw`text-xs text-gray-500 ml-1`}>
                        {product.category}
                      </Text>
                    </View>
                    <View style={tw`flex-row items-center`}>
                      <Icon
                        name="target"
                        size={14}
                        color={tw.color("gray-500")}
                      />
                      <Text style={tw`text-xs text-gray-500 ml-1`}>
                        Target: {product.targetSales}
                      </Text>
                    </View>
                  </View>

                  {/* Progress Bar */}
                  <View style={tw`h-2 bg-gray-200 rounded-full mb-1.5`}>
                    <View
                      style={[
                        tw`h-full rounded-full`,
                        salesProgress.progress >= 100
                          ? tw`bg-success-500`
                          : salesProgress.progress >= 70
                            ? tw`bg-warning-500`
                            : tw`bg-primary-500`,
                        { width: `${Math.min(salesProgress.progress, 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={tw`text-xs text-gray-500`}>
                    {salesProgress.unitsSold} / {salesProgress.target} terjual
                  </Text>
                </View>

                <View style={tw`items-end`}>
                  <Text style={tw`font-bold text-gray-800 mb-2`}>
                    {formatCompactCurrency(revenue)}
                  </Text>
                  <View
                    style={[
                      tw`px-3 py-1.5 rounded-full`,
                      product.margin >= 50
                        ? tw`bg-success-100`
                        : product.margin >= 30
                          ? tw`bg-warning-100`
                          : tw`bg-primary-100`,
                    ]}
                  >
                    <Text
                      style={[
                        tw`text-xs font-semibold`,
                        product.margin >= 50
                          ? tw`text-success-700`
                          : product.margin >= 30
                            ? tw`text-warning-700`
                            : tw`text-primary-700`,
                      ]}
                    >
                      {product.margin.toFixed(0)}% margin
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={tw`h-40 justify-center items-center`}>
            <View
              style={tw`w-24 h-24 rounded-full bg-primary-50 items-center justify-center mb-4`}
            >
              <Icon
                name="package-variant-off"
                size={40}
                color={tw.color("primary-500")}
              />
            </View>
            <Text style={tw`text-gray-500`}>Tidak ada produk</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );

  const renderTrendsTab = () => (
    <Animated.View
      style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
    >
      {/* Time Range Selector */}
      <View style={tw`flex-row gap-2 mb-5`}>
        {[
          { value: "week", label: "7 Hari", icon: "calendar-week" },
          { value: "month", label: "30 Hari", icon: "calendar-month-outline" },
          { value: "year", label: "1 Tahun", icon: "calendar-blank-outline" },
        ].map((range) => (
          <TouchableOpacity
            key={range.value}
            style={[
              tw`flex-1 py-3 rounded-xl items-center`,
              timeRange === range.value
                ? tw`bg-primary-500`
                : tw`bg-white border border-gray-200`,
              shadowStyles.soft,
            ]}
            onPress={() =>
              handleTimeRangeChange(range.value as "week" | "month" | "year")
            }
          >
            <Icon
              name={range.icon}
              size={16}
              color={timeRange === range.value ? "white" : tw.color("gray-600")}
              style={tw`mb-1`}
            />
            <Text
              style={[
                tw`text-xs font-semibold`,
                timeRange === range.value ? tw`text-white` : tw`text-gray-600`,
              ]}
            >
              {range.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Chart Type Selector */}
      <View style={tw`flex-row gap-2 mb-5`}>
        {["revenue", "profit", "units"].map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              tw`flex-1 py-3 rounded-xl items-center`,
              chartType === type
                ? tw`bg-primary-500`
                : tw`bg-white border border-gray-200`,
              shadowStyles.soft,
            ]}
            onPress={() =>
              handleChartTypeChange(type as "revenue" | "profit" | "units")
            }
          >
            <Icon
              name={
                type === "revenue"
                  ? "cash"
                  : type === "profit"
                    ? "trending-up"
                    : "package-variant"
              }
              size={16}
              color={chartType === type ? "white" : tw.color("gray-600")}
              style={tw`mb-1`}
            />
            <Text
              style={[
                tw`text-xs font-semibold`,
                chartType === type ? tw`text-white` : tw`text-gray-600`,
              ]}
            >
              {type === "revenue"
                ? "Revenue"
                : type === "profit"
                  ? "Profit"
                  : "Units"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Chart */}
      <View
        style={[
          tw`rounded-2xl bg-white p-5`,
          shadowStyles.medium,
          tw`border border-gray-100`,
        ]}
      >
        <View style={tw`flex-row justify-between items-center mb-4`}>
          <Text style={tw`text-lg font-semibold text-gray-800`}>
            Sales Trend
          </Text>
          <Text style={tw`text-sm text-gray-500`}>
            {timeRange === "week"
              ? "7 Hari Terakhir"
              : timeRange === "month"
                ? "30 Hari Terakhir"
                : "1 Tahun Terakhir"}
          </Text>
        </View>

        {chartData.length > 0 ? (
          <View style={tw`items-center`}>
            <VictoryChart
              theme={VictoryTheme.material}
              width={Math.min(width - 80, 320)}
              height={220}
              padding={{ top: 20, bottom: 50, left: 50, right: 20 }}
            >
              <VictoryAxis
                style={{
                  axis: { stroke: tw.color("gray-200")! },
                  tickLabels: {
                    fontSize: 10,
                    padding: 8,
                    fill: tw.color("gray-600")!,
                    angle: -45,
                  },
                  grid: { stroke: tw.color("gray-100")! },
                }}
              />
              <VictoryAxis
                dependentAxis
                style={{
                  axis: { stroke: tw.color("gray-200")! },
                  tickLabels: {
                    fontSize: 10,
                    padding: 5,
                    fill: tw.color("gray-600")!,
                  },
                  grid: { stroke: tw.color("gray-100")! },
                }}
                tickFormat={(t) => {
                  const num = Number(t);
                  if (num >= 1000000) return `${(num / 1000000).toFixed(0)}jt`;
                  if (num >= 1000) return `${(num / 1000).toFixed(0)}rb`;
                  return num.toString();
                }}
              />
              <VictoryLine
                data={chartData}
                x="date"
                y="value"
                style={{
                  data: {
                    stroke: tw.color("primary-500")!,
                    strokeWidth: 3,
                    strokeLinecap: "round",
                  },
                }}
                interpolation="natural"
                animate={{
                  duration: 500,
                  easing: "cubicInOut",
                }}
              />
            </VictoryChart>
          </View>
        ) : (
          <View style={tw`h-40 justify-center items-center`}>
            <View
              style={tw`w-24 h-24 rounded-full bg-primary-50 items-center justify-center mb-4`}
            >
              <Icon
                name="chart-line"
                size={40}
                color={tw.color("primary-500")}
              />
            </View>
            <Text style={tw`text-gray-500`}>Tidak ada data penjualan</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
        <View style={tw`flex-1 justify-center items-center`}>
          <View
            style={tw`w-24 h-24 rounded-full bg-primary-50 items-center justify-center mb-4`}
          >
            <Icon
              name="chart-donut"
              size={40}
              color={tw.color("primary-500")}
            />
          </View>
          <Text style={tw`text-gray-500`}>Memuat data laporan...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
      <ScrollView
        style={tw`flex-1`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={tw`pb-6`}
      >
        {/* Header */}
        <LinearGradient
          colors={[tw.color("primary-400")!, tw.color("primary-600")!]}
          style={tw`px-5 pt-14 pb-6 rounded-b-3xl`}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={tw`flex-row justify-between items-center mb-6`}>
            <View>
              <Text style={tw`text-2xl font-bold text-white mb-1`}>
                Analitik & Laporan
              </Text>
              <Text style={tw`text-primary-100 text-sm`}>
                Insights untuk Rachel's Hand
              </Text>
            </View>
            <TouchableOpacity
              onPress={refreshData}
              style={tw`w-10 h-10 rounded-full bg-white/20 items-center justify-center`}
            >
              <Icon name="refresh" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {/* Tabs - Modern Design */}
          <View style={[tw`bg-white rounded-xl p-1`, shadowStyles.soft]}>
            <View style={tw`flex-row`}>
              {[
                {
                  key: "overview",
                  icon: "chart-box-outline",
                  label: "Overview",
                },
                {
                  key: "products",
                  icon: "tag-outline",
                  label: "Products",
                },
                {
                  key: "trends",
                  icon: "trending-up",
                  label: "Trends",
                },
              ].map((tab) => {
                const isActive = activeTab === tab.key;

                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[
                      tw`flex-1 py-3 rounded-lg items-center`,
                      isActive && [
                        tw`bg-primary-50`,
                        {
                          borderBottomWidth: 2,
                          borderBottomColor: tw.color("primary-500"),
                        },
                      ],
                    ]}
                    onPress={() => handleTabPress(tab.key as any)}
                  >
                    <View style={tw`flex-row items-center`}>
                      <Icon
                        name={tab.icon}
                        size={20}
                        color={
                          isActive
                            ? tw.color("primary-600")
                            : tw.color("gray-500")
                        }
                      />
                      <Text
                        style={[
                          tw`text-sm font-semibold ml-2`,
                          isActive ? tw`text-primary-600` : tw`text-gray-500`,
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </LinearGradient>

        {/* Content */}
        <View style={tw`px-3 -mt-4`}>
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {activeTab === "overview" && renderOverviewTab()}
            {activeTab === "products" && renderProductsTab()}
            {activeTab === "trends" && renderTrendsTab()}
          </Animated.View>

          {/* Summary Card */}
          {products.length > 0 && (
            <Animated.View
              style={[
                tw`mt-4 mb-6`,
                { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
              ]}
            >
              <View
                style={[
                  tw`bg-white rounded-2xl p-5`,
                  shadowStyles.medium,
                  tw`border border-gray-100`,
                ]}
              >
                <Text style={tw`text-base font-semibold text-gray-800 mb-3`}>
                  📊 Ringkasan Bisnis
                </Text>
                <View style={tw`flex-row items-center mb-2`}>
                  <Icon
                    name="package-variant"
                    size={16}
                    color={tw.color("gray-500")}
                  />
                  <Text style={tw`text-sm text-gray-600 ml-2`}>
                    Total {products.length} produk aktif
                  </Text>
                </View>
                <View style={tw`flex-row items-center mb-2`}>
                  <Icon name="percent" size={16} color={tw.color("gray-500")} />
                  <Text style={tw`text-sm text-gray-600 ml-2`}>
                    Rata-rata margin {summary.avgProfitMargin.toFixed(1)}%
                  </Text>
                </View>
                {summary.bestProduct && (
                  <View style={tw`flex-row items-center`}>
                    <Icon
                      name="crown"
                      size={16}
                      color={tw.color("warning-500")}
                    />
                    <Text style={tw`text-sm text-gray-600 ml-2`}>
                      Produk terbaik:{" "}
                      <Text style={tw`font-semibold`}>
                        {summary.bestProduct.name}
                      </Text>{" "}
                      ({summary.bestProduct.margin.toFixed(1)}%)
                    </Text>
                  </View>
                )}
              </View>
            </Animated.View>
          )}

          {/* Action Buttons */}
          <Animated.View
            style={[
              tw`flex-row gap-3 mb-6`,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <TouchableOpacity
              style={[
                tw`flex-1 py-3.5 rounded-xl flex-row justify-center items-center`,
                shadowStyles.medium,
                tw`bg-primary-500`,
              ]}
              onPress={exportData}
            >
              <Icon name="export" size={18} color="white" />
              <Text style={tw`text-white font-semibold ml-2`}>
                Export Report
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                tw`w-14 rounded-xl items-center justify-center bg-white border border-gray-200`,
                shadowStyles.soft,
              ]}
              onPress={refreshData}
            >
              <Icon name="download" size={20} color={tw.color("gray-600")} />
            </TouchableOpacity>
          </Animated.View>

          {/* Last Updated */}
          <View style={tw`items-center pb-4`}>
            <Text style={tw`text-xs text-gray-400`}>
              Data diperbarui:{" "}
              {new Date().toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
