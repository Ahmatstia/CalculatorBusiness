import React, { useState, useEffect, useRef } from "react";
import { VictoryPie } from "victory-native";
import { Circle, G, Svg, Path, Text as SvgText } from "react-native-svg";

import {
  View,
  ScrollView,
  RefreshControl,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  SafeAreaView,
} from "react-native";
import { ProgressBar } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import {
  VictoryBar,
  VictoryChart,
  VictoryTheme,
  VictoryArea,
  VictoryAxis,
  VictoryClipContainer,
} from "victory-native";
import { LinearGradient } from "expo-linear-gradient";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product, SaleRecord } from "../types";

const { width } = Dimensions.get("window");

export default function HomeScreen({ navigation }: any) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [monthlyTarget, setMonthlyTarget] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [businessStats, setBusinessStats] = useState({
    totalCapital: 0,
    totalRevenue: 0,
    totalProfit: 0,
    productsCount: 0,
    salesCount: 0,
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const loadData = async () => {
    const [productsData, salesData, target] = await Promise.all([
      storage.getProducts(),
      storage.getSales(),
      storage.getMonthlyTarget(),
    ]);

    setProducts(productsData);
    setSales(salesData);
    setMonthlyTarget(target);

    const totalCapital =
      businessCalculations.calculateTotalCapital(productsData);
    const totalRevenue = businessCalculations.calculateTotalRevenue(
      salesData,
      productsData,
    );
    const totalProfit = businessCalculations.calculateTotalProfit(
      salesData,
      productsData,
    );

    setBusinessStats({
      totalCapital,
      totalRevenue,
      totalProfit,
      productsCount: productsData.length,
      salesCount: salesData.length,
    });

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
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData().finally(() => setRefreshing(false));
  };

  const calculateBusinessHealth = () => {
    const avgMargin =
      products.length > 0
        ? products.reduce((sum, p) => sum + p.margin, 0) / products.length
        : 0;

    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const salesThisMonth = sales.filter((s) => new Date(s.date) >= thisMonth);
    const salesLastMonth = sales.filter((s) => {
      const saleDate = new Date(s.date);
      return saleDate >= lastMonth && saleDate < thisMonth;
    });

    const salesTrend =
      salesThisMonth.length > salesLastMonth.length
        ? "up"
        : salesThisMonth.length < salesLastMonth.length
          ? "down"
          : "stable";

    return businessCalculations.calculateBusinessHealthScore(
      avgMargin,
      products.length,
      businessStats.totalProfit > 0,
      salesTrend,
    );
  };

  const healthScore = calculateBusinessHealth();
  const healthDescription =
    businessCalculations.getHealthScoreDescription(healthScore);

  const getHealthColor = () => {
    if (healthScore >= 90) return tw.color("success-500")!;
    if (healthScore >= 75) return tw.color("success-400")!;
    if (healthScore >= 60) return tw.color("warning-500")!;
    if (healthScore >= 40) return tw.color("warning-600")!;
    return tw.color("danger-500")!;
  };

  const getHealthIcon = () => {
    if (healthScore >= 90) return "heart-circle-outline";
    if (healthScore >= 75) return "heart-half-full";
    if (healthScore >= 60) return "heart-outline";
    if (healthScore >= 40) return "heart-broken-outline";
    return "heart-off-outline";
  };

  const calculateDailyProgress = () => {
    const today = new Date();
    const daysInMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0,
    ).getDate();
    const dayOfMonth = today.getDate();

    const targetToDate = (monthlyTarget / daysInMonth) * dayOfMonth;
    const progress =
      monthlyTarget > 0 ? businessStats.totalRevenue / targetToDate : 0;

    return {
      progress: Math.min(progress, 1),
      revenueToDate: businessStats.totalRevenue,
      targetToDate,
      remainingDays: daysInMonth - dayOfMonth,
    };
  };

  const dailyProgress = calculateDailyProgress();

  const topProducts = [...products]
    .sort((a, b) => {
      const salesA = sales
        .filter((s) => s.productId === a.id)
        .reduce((sum, s) => sum + s.quantity, 0);
      const salesB = sales
        .filter((s) => s.productId === b.id)
        .reduce((sum, s) => sum + s.quantity, 0);
      return salesB - salesA;
    })
    .slice(0, 4);

  const chartData = topProducts.map((product, index) => {
    const productSales = sales.filter((s) => s.productId === product.id);
    const totalQuantity = productSales.reduce((sum, s) => sum + s.quantity, 0);
    return {
      x: `${index + 1}`,
      y: totalQuantity,
      label:
        product.name.substring(0, 6) + (product.name.length > 6 ? "..." : ""),
      fullName: product.name,
    };
  });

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

  const getProductIcon = (category: string) => {
    const icons: Record<string, string> = {
      food: "food",
      drink: "cup-water",
      dessert: "cupcake",
      snack: "popcorn",
      bread: "bread-slice",
      coffee: "coffee",
      default: "tag-heart-outline",
    };
    return icons[category] || icons.default;
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
      <ScrollView
        style={tw`flex-1`}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[tw.color("primary-500")!]}
            tintColor={tw.color("primary-500")}
            title="Pull to refresh..."
          />
        }
        contentContainerStyle={tw`pb-6`}
      >
        {/* Header dengan Gradient */}
        <LinearGradient
          colors={[tw.color("primary-400")!, tw.color("primary-600")!]}
          style={tw`px-5 pt-5 pb-8 rounded-b-3xl`}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={tw`flex-row justify-between items-center mb-6`}>
              <View>
                <Text style={tw`text-2xl font-bold text-white mb-1`}>
                  Rachel's Hand
                </Text>
                <Text style={tw`text-primary-100 text-sm`}>
                  Dashboard Bisnis Anda
                </Text>
              </View>
              <TouchableOpacity
                style={tw`w-10 h-10 bg-white/20 rounded-full items-center justify-center`}
                onPress={() => navigation.navigate("Settings")}
              >
                <Icon name="bell-outline" size={20} color="white" />
              </TouchableOpacity>
            </View>

            {/* Business Health Card */}
            <View
              style={[
                tw`bg-white/95 rounded-3xl p-5`,
                shadowStyles.medium,
                { opacity: 0.95 },
              ]}
            >
              <View style={tw`flex-row items-center justify-between mb-4`}>
                <View style={tw`flex-row items-center`}>
                  <View
                    style={tw`w-12 h-12 bg-pink-50 rounded-2xl items-center justify-center mr-4`}
                  >
                    <Icon
                      name={getHealthIcon()}
                      size={28}
                      color={getHealthColor()}
                    />
                  </View>
                  <View>
                    <Text style={tw`text-sm text-gray-600`}>
                      Kesehatan Bisnis
                    </Text>
                    <Text style={tw`text-lg font-bold text-gray-800`}>
                      {healthDescription}
                    </Text>
                  </View>
                </View>
                <View style={tw`items-end`}>
                  <Text
                    style={[
                      tw`text-3xl font-bold`,
                      { color: getHealthColor() },
                    ]}
                  >
                    {Math.round(healthScore)}
                  </Text>
                  <Text style={tw`text-xs text-gray-500`}>/100</Text>
                </View>
              </View>

              <View
                style={tw`relative h-3 bg-gray-100 rounded-full overflow-hidden mb-3`}
              >
                <Animated.View
                  style={[
                    tw`absolute h-full rounded-full`,
                    {
                      backgroundColor: getHealthColor(),
                      width: `${healthScore}%`,
                    },
                  ]}
                />
              </View>

              <View style={tw`flex-row justify-between px-1`}>
                <Text style={tw`text-xs text-gray-500`}>Kurang</Text>
                <Text style={tw`text-xs text-gray-500`}>Cukup</Text>
                <Text style={tw`text-xs text-gray-500`}>Baik</Text>
                <Text style={tw`text-xs text-gray-500`}>Sangat Baik</Text>
              </View>
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Quick Stats Grid */}
        <View style={tw`px-5 -mt-4`}>
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={tw`flex-row flex-wrap justify-between`}>
              {[
                {
                  icon: "wallet-outline",
                  label: "Modal",
                  value: businessStats.totalCapital,
                  color: "text-violet-600",
                  bg: "bg-violet-50",
                },
                {
                  icon: "trending-up",
                  label: "Pendapatan",
                  value: businessStats.totalRevenue,
                  color: "text-emerald-600",
                  bg: "bg-emerald-50",
                },
                {
                  icon: "cash-multiple",
                  label: "Keuntungan",
                  value: businessStats.totalProfit,
                  color: "text-amber-600",
                  bg: "bg-amber-50",
                },
                {
                  icon: "package-variant",
                  label: "Produk",
                  value: businessStats.productsCount,
                  color: "text-blue-600",
                  bg: "bg-blue-50",
                },
              ].map((stat, index) => (
                <View key={index} style={tw`w-[48%] mb-3`}>
                  <View
                    style={[
                      tw`p-3 rounded-xl ${stat.bg}`, // Gabungkan di sini
                      { borderWidth: 0.5, borderColor: tw.color("gray-200") },
                    ]}
                  >
                    {/* Simple icon and label */}
                    <View style={tw`flex-row items-center mb-2`}>
                      <Icon
                        name={stat.icon}
                        size={16}
                        color={tw.color(stat.color.replace("text-", ""))}
                        style={tw`mr-2`}
                      />
                      <Text style={tw`text-xs font-medium text-gray-600`}>
                        {stat.label}
                      </Text>
                    </View>

                    {/* Value - clean and simple */}
                    <Text style={tw`text-lg font-bold text-gray-800`}>
                      {index === 3
                        ? stat.value.toString()
                        : formatCompactCurrency(stat.value)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>
        </View>

        {/* Quick Actions */}
        <View style={tw`px-5 mb-6`}>
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={tw`flex-row flex-wrap justify-between`}>
              {[
                {
                  icon: "plus-circle",
                  label: "Tambah",
                  color: "primary-600",
                  screen: "AddProduct",
                },
                {
                  icon: "cart-plus",
                  label: "Penjualan",
                  color: "success-600",
                  screen: "AddSale",
                },
                {
                  icon: "chart-line",
                  label: "Analisis",
                  color: "blue-600",
                  screen: "Analytics",
                },
                {
                  icon: "calculator-variant",
                  label: "Hitung",
                  color: "amber-600",
                  screen: "Calculator",
                },
              ].map((action, index) => (
                <TouchableOpacity
                  key={index}
                  style={tw`w-1/4 px-1`}
                  onPress={() => navigation.navigate(action.screen)}
                  activeOpacity={0.9}
                >
                  <View style={tw`items-center py-2`}>
                    <View
                      style={[
                        tw`w-10 h-10 rounded-lg items-center justify-center mb-1.5`,
                        { backgroundColor: tw.color(action.color) + "10" },
                      ]}
                    >
                      <Icon
                        name={action.icon}
                        size={18}
                        color={tw.color(action.color)}
                      />
                    </View>
                    <Text style={tw`text-xs text-center text-gray-700`}>
                      {action.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        </View>

        {/* Monthly Target dengan Progress */}
        <View style={tw`px-5 mb-6`}>
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={tw`bg-gray-50 p-3 rounded-lg`}>
              <View style={tw`flex-row justify-between items-center mb-2`}>
                <Text style={tw`text-sm font-medium text-gray-700`}>
                  Target Bulan Ini
                </Text>
                <Text style={tw`text-xs text-gray-500`}>
                  {dailyProgress.remainingDays}d left
                </Text>
              </View>

              {/* Progress bar dengan label */}
              <View style={tw`mb-2`}>
                <View style={tw`flex-row justify-between mb-1`}>
                  <Text style={tw`text-xs text-gray-500`}>
                    {Math.round(dailyProgress.progress * 100)}%
                  </Text>
                  <Text style={tw`text-xs text-gray-500`}>
                    {formatCompactCurrency(dailyProgress.revenueToDate)} /{" "}
                    {formatCompactCurrency(dailyProgress.targetToDate)}
                  </Text>
                </View>
                <View style={tw`h-1 bg-gray-200 rounded-full overflow-hidden`}>
                  <View
                    style={[
                      tw`h-full rounded-full`,
                      {
                        width: `${Math.min(dailyProgress.progress * 100, 100)}%`,
                        backgroundColor: tw.color("primary-500"),
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Kebutuhan harian */}
              {dailyProgress.progress < 1 &&
                dailyProgress.remainingDays > 0 && (
                  <Text style={tw`text-xs text-gray-600`}>
                    Butuh{" "}
                    {formatCompactCurrency(
                      (dailyProgress.targetToDate -
                        dailyProgress.revenueToDate) /
                        dailyProgress.remainingDays,
                    )}
                    /hari
                  </Text>
                )}
            </View>
          </Animated.View>
        </View>

        {/* Pie Chart untuk Distribusi Data */}
        {chartData.length > 0 && (
          <View style={tw`px-5 mb-6`}>
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }}
            >
              <View style={tw`bg-white p-4 rounded-xl border border-gray-100`}>
                <Text style={tw`text-sm font-semibold text-gray-700 mb-3`}>
                  Distribusi Data
                </Text>

                <View style={tw`flex-row items-center`}>
                  {/* Pie Chart */}
                  <View style={tw`relative w-28 h-28 mr-4`}>
                    <Svg width="112" height="112" viewBox="0 0 100 100">
                      {/* Pie Chart segments */}
                      {(() => {
                        // Validasi data
                        const validChartData = chartData.filter(
                          (item) =>
                            typeof item.y === "number" &&
                            !isNaN(item.y) &&
                            item.y > 0,
                        );

                        if (validChartData.length === 0) {
                          return (
                            <Circle cx="50" cy="50" r="40" fill="#e5e7eb" />
                          );
                        }

                        const total = validChartData.reduce(
                          (sum, item) => sum + item.y,
                          0,
                        );

                        if (total === 0) {
                          return (
                            <Circle cx="50" cy="50" r="40" fill="#e5e7eb" />
                          );
                        }

                        let currentAngle = 0;
                        const colors = [
                          "#3b82f6", // Biru
                          "#10b981", // Hijau
                          "#f59e0b", // Oranye
                          "#ef4444", // Merah
                          "#8b5cf6", // Ungu
                          "#ec4899", // Pink
                          "#06b6d4", // Cyan
                          "#84cc16", // Lime
                        ];

                        // Hitung sudut untuk setiap segment
                        const segments = validChartData.map((item, index) => {
                          const percentage = item.y / total;
                          const angle = percentage * 360;
                          const largeArcFlag = angle > 180 ? 1 : 0;

                          // Koordinat untuk pie segment
                          const x1 =
                            50 + 40 * Math.cos((currentAngle * Math.PI) / 180);
                          const y1 =
                            50 + 40 * Math.sin((currentAngle * Math.PI) / 180);

                          const x2 =
                            50 +
                            40 *
                              Math.cos(
                                ((currentAngle + angle) * Math.PI) / 180,
                              );
                          const y2 =
                            50 +
                            40 *
                              Math.sin(
                                ((currentAngle + angle) * Math.PI) / 180,
                              );

                          const pathData = [
                            `M 50 50`,
                            `L ${x1} ${y1}`,
                            `A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                            `L 50 50`,
                          ].join(" ");

                          const segment = (
                            <Path
                              key={index}
                              d={pathData}
                              fill={colors[index % colors.length]}
                              stroke="#ffffff"
                              strokeWidth="1"
                            />
                          );

                          currentAngle += angle;
                          return segment;
                        });

                        return segments;
                      })()}
                    </Svg>

                    {/* Label tengah pie chart (opsional) */}
                    <View
                      style={tw`absolute inset-0 justify-center items-center`}
                    >
                      <Text style={tw`text-lg font-bold text-gray-800`}>
                        {chartData.length}
                      </Text>
                      <Text style={tw`text-xs text-gray-500`}>Kategori</Text>
                    </View>
                  </View>

                  {/* Legend */}
                  <View style={tw`flex-1`}>
                    {(() => {
                      // Filter data yang valid
                      const validChartData = chartData.filter(
                        (item) => typeof item.y === "number" && !isNaN(item.y),
                      );

                      const total = validChartData.reduce(
                        (sum, d) => sum + d.y,
                        0,
                      );

                      // Jika tidak ada data valid
                      if (validChartData.length === 0 || total === 0) {
                        return (
                          <View style={tw`items-center justify-center py-4`}>
                            <Text style={tw`text-sm text-gray-500`}>
                              Belum ada data
                            </Text>
                          </View>
                        );
                      }

                      return validChartData.slice(0, 8).map((item, index) => {
                        const percentage =
                          total > 0 ? (item.y / total) * 100 : 0;
                        const percentageText = isNaN(percentage)
                          ? "0"
                          : percentage.toFixed(1);

                        return (
                          <View
                            key={index}
                            style={tw`flex-row items-center mb-2`}
                          >
                            <View
                              style={[
                                tw`w-3 h-3 rounded-full mr-2`,
                                {
                                  backgroundColor:
                                    index === 0
                                      ? "#3b82f6"
                                      : index === 1
                                        ? "#10b981"
                                        : index === 2
                                          ? "#f59e0b"
                                          : index === 3
                                            ? "#ef4444"
                                            : index === 4
                                              ? "#8b5cf6"
                                              : index === 5
                                                ? "#ec4899"
                                                : index === 6
                                                  ? "#06b6d4"
                                                  : "#84cc16",
                                },
                              ]}
                            />
                            <View style={tw`flex-1`}>
                              <Text
                                style={tw`text-xs text-gray-700`}
                                numberOfLines={1}
                              >
                                {item.label || `Item ${index + 1}`}
                              </Text>
                            </View>
                            <View style={tw`items-end`}>
                              <Text
                                style={tw`text-xs font-semibold text-gray-800`}
                              >
                                {percentageText}%
                              </Text>
                              <Text style={tw`text-xs text-gray-500`}>
                                {item.y || 0}
                              </Text>
                            </View>
                          </View>
                        );
                      });
                    })()}
                  </View>
                </View>

                {/* Total dengan validasi */}
                <View style={tw`mt-3 pt-3 border-t border-gray-100`}>
                  <View style={tw`flex-row justify-between items-center`}>
                    <Text style={tw`text-xs text-gray-500`}>Total:</Text>
                    <Text style={tw`text-sm font-bold text-primary-600`}>
                      {(() => {
                        const total = chartData
                          .filter(
                            (item) =>
                              typeof item.y === "number" && !isNaN(item.y),
                          )
                          .reduce((sum, item) => sum + item.y, 0);
                        return total || 0;
                      })()}
                    </Text>
                  </View>
                </View>
              </View>
            </Animated.View>
          </View>
        )}

        {/* Recent Products - Minimalis */}
        {products.length > 0 && (
          <View style={tw`px-5 mb-6`}>
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }}
            >
              <View>
                <View style={tw`flex-row justify-between items-center mb-3`}>
                  <Text style={tw`text-sm font-semibold text-gray-700`}>
                    Produk Terbaru
                  </Text>
                  <Text style={tw`text-xs text-gray-500`}>
                    {products.length} produk
                  </Text>
                </View>

                <View style={tw`bg-white rounded-lg border border-gray-100`}>
                  {products.slice(0, 3).map((product) => {
                    const productSales = sales.filter(
                      (s) => s.productId === product.id,
                    );
                    const totalSold = productSales.reduce(
                      (sum, s) => sum + s.quantity,
                      0,
                    );

                    return (
                      <TouchableOpacity
                        key={product.id}
                        style={tw`flex-row items-center p-3 border-b border-gray-100 last:border-b-0`}
                        onPress={() =>
                          navigation.navigate("ProductDetail", {
                            productId: product.id,
                          })
                        }
                        activeOpacity={0.8}
                      >
                        {/* Icon */}
                        <View
                          style={tw`w-10 h-10 bg-primary-50 rounded-lg items-center justify-center mr-3`}
                        >
                          <Icon
                            name={getProductIcon(product.category)}
                            size={18}
                            color={tw.color("primary-500")}
                          />
                        </View>

                        {/* Info */}
                        <View style={tw`flex-1`}>
                          <Text
                            style={tw`text-sm font-medium text-gray-800 mb-1`}
                            numberOfLines={1}
                          >
                            {product.name}
                          </Text>
                          <View style={tw`flex-row items-center`}>
                            <Text style={tw`text-xs text-gray-600 mr-3`}>
                              {formatCompactCurrency(product.sellingPrice)}
                            </Text>
                            <Text style={tw`text-xs text-gray-600`}>
                              {totalSold} terjual
                            </Text>
                          </View>
                        </View>

                        {/* Margin */}
                        <View style={tw`items-end`}>
                          <Text
                            style={[
                              tw`text-sm font-semibold`,
                              product.margin >= 40
                                ? tw`text-success-600`
                                : product.margin >= 25
                                  ? tw`text-amber-600`
                                  : tw`text-red-600`,
                            ]}
                          >
                            {product.margin.toFixed(0)}%
                          </Text>
                          <Text style={tw`text-xs text-gray-500 mt-1`}>
                            {formatCompactCurrency(product.costPerUnit)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}

                  {products.length > 3 && (
                    <TouchableOpacity
                      style={tw`p-3 border-t border-gray-100`}
                      onPress={() => navigation.navigate("Products")}
                    >
                      <Text style={tw`text-sm text-primary-600 text-center`}>
                        Lihat {products.length - 3} produk lainnya
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </Animated.View>
          </View>
        )}
        {/* Empty State untuk First Time User */}
        {products.length === 0 && (
          <View style={tw`px-5 mb-10`}>
            <Animated.View
              style={[
                tw`items-center py-10`,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: fadeAnim }],
                },
              ]}
            >
              <View
                style={[
                  tw`w-32 h-32 rounded-3xl items-center justify-center mb-6`,
                  shadowStyles.medium,
                  { backgroundColor: tw.color("primary-50")! },
                ]}
              >
                <Icon
                  name="clipboard-text-outline"
                  size={48}
                  color={tw.color("primary-500")!}
                />
              </View>
              <Text
                style={tw`text-2xl font-bold text-gray-800 mb-3 text-center`}
              >
                Selamat Datang di Rachel's Hand! ✨
              </Text>
              <Text
                style={tw`text-center text-gray-600 text-sm mb-8 px-6 leading-6`}
              >
                Mulai kelola bisnis kuliner Anda dengan mudah. Tambahkan produk
                pertama Anda untuk mulai melacak penjualan, keuntungan, dan
                kesehatan bisnis.
              </Text>
              <TouchableOpacity
                style={[
                  tw`px-8 py-4 rounded-2xl flex-row items-center`,
                  shadowStyles.medium,
                  tw`bg-primary-500`,
                ]}
                onPress={() => navigation.navigate("AddProduct")}
                activeOpacity={0.8}
              >
                <Icon name="plus" size={20} color="white" />
                <Text style={tw`text-white font-bold ml-2`}>
                  Tambah Produk Pertama
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={tw`mt-4`}
                onPress={() => navigation.navigate("Calculator")}
              >
                <Text style={tw`text-primary-500 font-semibold text-sm`}>
                  Atau coba kalkulator modal dulu →
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        )}
        {/* Footer - Modern & Simple */}
        <View style={tw`px-5 py-6`}>
          <View style={tw`items-center`}>
            {/* Brand with icon */}
            <View style={tw`flex-row items-center mb-4`}>
              <View
                style={tw`w-10 h-10 bg-primary-500 rounded-xl items-center justify-center mr-3`}
              >
                <Icon name="hand-heart" size={20} color="white" />
              </View>
              <View>
                <Text style={tw`text-xl font-bold text-gray-800`}>
                  Rachel's Hand
                </Text>
                <Text style={tw`text-xs text-primary-600 font-medium`}>
                  Business Tools
                </Text>
              </View>
            </View>

            {/* Simple stats */}
            <View style={tw`flex-row justify-center gap-6 mb-4`}>
              <View style={tw`items-center`}>
                <Text style={tw`text-lg font-bold text-gray-800`}>
                  {products.length}
                </Text>
                <Text style={tw`text-xs text-gray-500`}>Products</Text>
              </View>

              <View style={tw`w-px h-6 bg-gray-200`} />

              <View style={tw`items-center`}>
                <Text style={tw`text-lg font-bold text-primary-600`}>v1.0</Text>
                <Text style={tw`text-xs text-gray-500`}>Version</Text>
              </View>
            </View>

            {/* Copyright */}
            <Text style={tw`text-xs text-gray-400 text-center`}>
              © {new Date().getFullYear()} • Made for entrepreneurs
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Floating Action Button untuk Add Sale */}
      {products.length > 0 && (
        <Animated.View
          style={[
            tw`absolute bottom-6 right-5`,
            {
              opacity: fadeAnim,
              transform: [{ scale: fadeAnim }],
            },
          ]}
        >
          <TouchableOpacity
            style={[
              tw`w-16 h-16 rounded-full items-center justify-center`,
              shadowStyles.hard,
              tw`bg-primary-500`,
            ]}
            onPress={() => navigation.navigate("AddProduct")}
            activeOpacity={0.8}
          >
            <Icon name="cart-plus" size={26} color="white" />
          </TouchableOpacity>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
