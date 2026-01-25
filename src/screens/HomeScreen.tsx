import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  RefreshControl,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  SafeAreaView,
  Image,
} from "react-native";
import { ProgressBar } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import {
  VictoryBar,
  VictoryChart,
  VictoryTheme,
  VictoryAxis,
  VictoryLabel,
} from "victory-native";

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
  const [fadeAnim] = useState(new Animated.Value(0));

  const loadData = async () => {
    const [productsData, salesData, target] = await Promise.all([
      storage.getProducts(),
      storage.getSales(),
      storage.getMonthlyTarget(),
    ]);

    setProducts(productsData);
    setSales(salesData);
    setMonthlyTarget(target);

    // Calculate business stats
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

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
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
    if (healthScore >= 90) return "#22c55e"; // Excellent
    if (healthScore >= 75) return "#10b981"; // Good
    if (healthScore >= 60) return "#f59e0b"; // Fair
    if (healthScore >= 40) return "#f97316"; // Needs Improvement
    return "#ef4444"; // Poor
  };

  const getHealthIcon = () => {
    if (healthScore >= 90) return "emoticon-happy-outline";
    if (healthScore >= 75) return "emoticon-outline";
    if (healthScore >= 60) return "emoticon-neutral-outline";
    if (healthScore >= 40) return "emoticon-sad-outline";
    return "emoticon-angry-outline";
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

  // Chart data for top selling products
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
      drink: "cup",
      dessert: "cake",
      snack: "popcorn",
      bread: "bread-slice",
      coffee: "coffee",
      default: "tag-outline",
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
            colors={["#ec4899"]}
            tintColor="#ec4899"
            title="Pull to refresh..."
          />
        }
        contentContainerStyle={tw`pb-6`}
      >
        {/* Header dengan Gradient */}
        <View
          style={tw`bg-gradient-to-b from-primary-500 to-primary-600 px-6 pt-12 pb-8 rounded-b-3xl`}
        >
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={tw`flex-row justify-between items-center mb-6`}>
              <View>
                <Text style={tw`text-2xl font-bold text-white mb-1`}>
                  Rachel's Hand
                </Text>
                <Text style={tw`text-primary-100 text-sm`}>
                  Selamat datang kembali!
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
            <View style={[tw`bg-white rounded-2xl p-5`, shadowStyles.medium]}>
              <View style={tw`flex-row items-center justify-between mb-4`}>
                <View style={tw`flex-row items-center`}>
                  <View
                    style={tw`w-10 h-10 bg-primary-50 rounded-xl items-center justify-center mr-3`}
                  >
                    <Icon
                      name={getHealthIcon()}
                      size={24}
                      color={getHealthColor()}
                    />
                  </View>
                  <View>
                    <Text style={tw`text-sm text-neutral-600`}>
                      Kesehatan Bisnis
                    </Text>
                    <Text style={tw`text-lg font-bold text-neutral-800`}>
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
                  <Text style={tw`text-xs text-neutral-500`}>/100</Text>
                </View>
              </View>

              <View
                style={tw`relative h-3 bg-neutral-200 rounded-full overflow-hidden mb-2`}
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

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-xs text-neutral-500`}>Kurang</Text>
                <Text style={tw`text-xs text-neutral-500`}>Cukup</Text>
                <Text style={tw`text-xs text-neutral-500`}>Baik</Text>
                <Text style={tw`text-xs text-neutral-500`}>Sangat Baik</Text>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* Quick Stats Grid */}
        <View style={tw`px-6 -mt-4 mb-6`}>
          <Animated.View
            style={[
              tw`flex-row flex-wrap justify-between`,
              { opacity: fadeAnim },
            ]}
          >
            {[
              {
                icon: "wallet-outline",
                label: "Modal",
                value: businessStats.totalCapital,
                color: "#8b5cf6",
                bgColor: "bg-purple-50",
                textColor: "text-purple-700",
              },
              {
                icon: "trending-up",
                label: "Pendapatan",
                value: businessStats.totalRevenue,
                color: "#22c55e",
                bgColor: "bg-green-50",
                textColor: "text-green-700",
              },
              {
                icon: "cash",
                label: "Untung",
                value: businessStats.totalProfit,
                color: "#f59e0b",
                bgColor: "bg-yellow-50",
                textColor: "text-yellow-700",
              },
              {
                icon: "package-variant",
                label: "Produk",
                value: businessStats.productsCount,
                color: "#3b82f6",
                bgColor: "bg-blue-50",
                textColor: "text-blue-700",
              },
            ].map((stat, index) => (
              <TouchableOpacity
                key={index}
                style={tw`w-[48%] mb-3`}
                onPress={() => {
                  if (index === 3) navigation.navigate("Products");
                }}
              >
                <View
                  style={[
                    tw`p-4 rounded-2xl`,
                    shadowStyles.soft,
                    tw`${stat.bgColor}`,
                  ]}
                >
                  <View style={tw`flex-row items-center mb-2`}>
                    <View
                      style={[
                        tw`w-10 h-10 rounded-xl items-center justify-center mr-3`,
                        { backgroundColor: `${stat.color}20` },
                      ]}
                    >
                      <Icon name={stat.icon} size={20} color={stat.color} />
                    </View>
                    <Text style={tw`text-sm font-medium ${stat.textColor}`}>
                      {stat.label}
                    </Text>
                  </View>
                  <Text style={tw`text-xl font-bold text-neutral-800`}>
                    {index === 3
                      ? stat.value.toString()
                      : formatCompactCurrency(stat.value)}
                  </Text>
                  <Text style={tw`text-xs text-neutral-500 mt-1`}>
                    {index !== 3 && `Detail: ${formatCurrency(stat.value)}`}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </Animated.View>
        </View>

        {/* Monthly Target dengan Progress */}
        <View style={tw`px-6 mb-6`}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={[tw`bg-white p-5 rounded-2xl`, shadowStyles.medium]}>
              <View style={tw`flex-row justify-between items-center mb-4`}>
                <View>
                  <Text style={tw`text-lg font-bold text-neutral-800`}>
                    Target Bulanan
                  </Text>
                  <Text style={tw`text-sm text-neutral-500`}>
                    {dailyProgress.remainingDays} hari tersisa
                  </Text>
                </View>
                <View style={tw`items-end`}>
                  <Text style={tw`text-2xl font-bold text-primary-500`}>
                    {Math.round(dailyProgress.progress * 100)}%
                  </Text>
                  <Text style={tw`text-xs text-neutral-500`}>Terpenuhi</Text>
                </View>
              </View>

              <ProgressBar
                progress={dailyProgress.progress}
                color={dailyProgress.progress >= 1 ? "#22c55e" : "#ec4899"}
                style={tw`h-3 rounded-full mb-4 bg-neutral-200`}
              />

              <View style={tw`flex-row justify-between items-center`}>
                <View>
                  <Text style={tw`text-xs text-neutral-500`}>Terkumpul</Text>
                  <Text style={tw`text-base font-bold text-neutral-800`}>
                    {formatCompactCurrency(dailyProgress.revenueToDate)}
                  </Text>
                </View>
                <Icon name="arrow-right" size={20} color="#9ca3af" />
                <View style={tw`items-end`}>
                  <Text style={tw`text-xs text-neutral-500`}>Target</Text>
                  <Text style={tw`text-base font-bold text-neutral-800`}>
                    {formatCompactCurrency(dailyProgress.targetToDate)}
                  </Text>
                </View>
              </View>

              {dailyProgress.progress < 1 && (
                <View style={tw`mt-4 p-3 bg-warning-50 rounded-xl`}>
                  <Text style={tw`text-xs text-warning-800 font-medium mb-1`}>
                    📈 Perlu{" "}
                    {formatCompactCurrency(
                      dailyProgress.targetToDate - dailyProgress.revenueToDate,
                    )}{" "}
                    lagi
                  </Text>
                  <Text style={tw`text-xs text-neutral-700`}>
                    Rata-rata Rp{" "}
                    {formatCompactCurrency(
                      (dailyProgress.targetToDate -
                        dailyProgress.revenueToDate) /
                        dailyProgress.remainingDays,
                    )}
                    /hari
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>
        </View>

        {/* Top Products Chart */}
        {chartData.length > 0 && (
          <View style={tw`px-6 mb-6`}>
            <Animated.View style={{ opacity: fadeAnim }}>
              <View style={[tw`bg-white p-5 rounded-2xl`, shadowStyles.medium]}>
                <View style={tw`flex-row justify-between items-center mb-4`}>
                  <Text style={tw`text-lg font-bold text-neutral-800`}>
                    Produk Terlaris
                  </Text>
                  <TouchableOpacity
                    style={tw`flex-row items-center`}
                    onPress={() => navigation.navigate("Products")}
                  >
                    <Text style={tw`text-primary-500 text-sm font-medium mr-1`}>
                      Lihat Semua
                    </Text>
                    <Icon name="chevron-right" size={16} color="#ec4899" />
                  </TouchableOpacity>
                </View>

                <VictoryChart
                  theme={VictoryTheme.material}
                  width={width - 48}
                  height={200}
                  domainPadding={{ x: 30 }}
                  padding={{ top: 20, bottom: 50, left: 50, right: 20 }}
                >
                  <VictoryBar
                    data={chartData}
                    style={{
                      data: {
                        fill: ({ datum }) =>
                          datum.y === Math.max(...chartData.map((d) => d.y))
                            ? "#ec4899"
                            : "#fbcfe8",
                        width: 24,
                      },
                    }}
                    cornerRadius={{ top: 6 }}
                    animate={{
                      duration: 1000,
                      onLoad: { duration: 500 },
                    }}
                  />
                  <VictoryAxis
                    style={{
                      axis: { stroke: "#e5e7eb" },
                      tickLabels: {
                        fontSize: 10,
                        padding: 8,
                        fill: "#6b7280",
                      },
                    }}
                    tickFormat={(tick, index) =>
                      chartData[index]?.label || tick
                    }
                  />
                  <VictoryAxis
                    dependentAxis
                    style={{
                      axis: { stroke: "#e5e7eb" },
                      tickLabels: {
                        fontSize: 10,
                        padding: 5,
                        fill: "#6b7280",
                      },
                    }}
                    tickFormat={(tick) => `${tick} unit`}
                  />
                </VictoryChart>

                <View style={tw`mt-4 flex-row flex-wrap gap-2`}>
                  {chartData.map((item, index) => (
                    <View key={index} style={tw`flex-row items-center`}>
                      <View
                        style={[
                          tw`w-3 h-3 rounded-full mr-1`,
                          item.y === Math.max(...chartData.map((d) => d.y))
                            ? tw`bg-primary-500`
                            : tw`bg-primary-300`,
                        ]}
                      />
                      <Text style={tw`text-xs text-neutral-600`}>
                        {item.label}: {item.y} unit
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </Animated.View>
          </View>
        )}

        {/* Recent Products */}
        {products.length > 0 && (
          <View style={tw`px-6 mb-6`}>
            <Animated.View style={{ opacity: fadeAnim }}>
              <View style={[tw`bg-white p-5 rounded-2xl`, shadowStyles.medium]}>
                <View style={tw`flex-row justify-between items-center mb-4`}>
                  <Text style={tw`text-lg font-bold text-neutral-800`}>
                    Produk Terbaru
                  </Text>
                  <Text style={tw`text-sm text-neutral-500`}>
                    {products.length} produk
                  </Text>
                </View>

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
                      style={tw`flex-row items-center py-4 border-b border-neutral-100 last:border-b-0`}
                      onPress={() =>
                        navigation.navigate("ProductDetail", {
                          productId: product.id,
                        })
                      }
                    >
                      <View
                        style={tw`w-12 h-12 bg-primary-50 rounded-xl items-center justify-center mr-4`}
                      >
                        <Icon
                          name={getProductIcon(product.category)}
                          size={22}
                          color="#ec4899"
                        />
                      </View>
                      <View style={tw`flex-1`}>
                        <Text style={tw`font-semibold text-neutral-800 mb-1`}>
                          {product.name}
                        </Text>
                        <View style={tw`flex-row items-center`}>
                          <View style={tw`flex-row items-center mr-3`}>
                            <Icon name="sale" size={14} color="#6b7280" />
                            <Text style={tw`text-xs text-neutral-600 ml-1`}>
                              {totalSold} terjual
                            </Text>
                          </View>
                          <View style={tw`flex-row items-center`}>
                            <Icon name="tag" size={14} color="#6b7280" />
                            <Text style={tw`text-xs text-neutral-600 ml-1`}>
                              {formatCompactCurrency(product.sellingPrice)}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <View style={tw`items-end`}>
                        <View
                          style={[
                            tw`px-2 py-1 rounded-full`,
                            product.margin >= 40
                              ? tw`bg-success-100`
                              : product.margin >= 25
                                ? tw`bg-warning-100`
                                : tw`bg-danger-100`,
                          ]}
                        >
                          <Text
                            style={[
                              tw`text-xs font-semibold`,
                              product.margin >= 40
                                ? tw`text-success-700`
                                : product.margin >= 25
                                  ? tw`text-warning-700`
                                  : tw`text-danger-700`,
                            ]}
                          >
                            {product.margin.toFixed(0)}% margin
                          </Text>
                        </View>
                        <Text style={tw`text-xs text-neutral-500 mt-2`}>
                          Modal: {formatCompactCurrency(product.costPerUnit)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {products.length > 3 && (
                  <TouchableOpacity
                    style={tw`mt-4 pt-4 border-t border-neutral-100 flex-row items-center justify-center`}
                    onPress={() => navigation.navigate("Products")}
                  >
                    <Text style={tw`text-primary-500 font-medium text-sm mr-1`}>
                      Lihat {products.length - 3} produk lainnya
                    </Text>
                    <Icon name="chevron-right" size={16} color="#ec4899" />
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
          </View>
        )}

        {/* Quick Actions dengan Grid yang Rapi */}
        <View style={tw`px-6 mb-8`}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <Text style={tw`text-lg font-bold text-neutral-800 mb-4`}>
              Cepat & Mudah
            </Text>
            <View style={tw`flex-row flex-wrap justify-between`}>
              {[
                {
                  icon: "plus-circle",
                  label: "Tambah Produk",
                  color: "#ec4899",
                  screen: "AddProduct",
                  bgColor: "bg-primary-50",
                },
                {
                  icon: "cart-plus",
                  label: "Catat Penjualan",
                  color: "#22c55e",
                  screen: "AddSale",
                  bgColor: "bg-green-50",
                },
                {
                  icon: "chart-line",
                  label: "Analisis",
                  color: "#3b82f6",
                  screen: "Analytics",
                  bgColor: "bg-blue-50",
                },
                {
                  icon: "calculator-variant",
                  label: "Kalkulator",
                  color: "#f59e0b",
                  screen: "Calculator",
                  bgColor: "bg-yellow-50",
                },
              ].map((action, index) => (
                <TouchableOpacity
                  key={index}
                  style={tw`w-[48%] mb-3`}
                  onPress={() => navigation.navigate(action.screen)}
                >
                  <View
                    style={[
                      tw`p-4 rounded-2xl items-center`,
                      shadowStyles.soft,
                      tw`${action.bgColor}`,
                    ]}
                  >
                    <View
                      style={[
                        tw`w-14 h-14 rounded-full items-center justify-center mb-3`,
                        { backgroundColor: `${action.color}20` },
                      ]}
                    >
                      <Icon name={action.icon} size={24} color={action.color} />
                    </View>
                    <Text
                      style={tw`text-center font-medium text-neutral-800 mb-1`}
                    >
                      {action.label}
                    </Text>
                    <Text style={tw`text-xs text-center text-neutral-500`}>
                      Tekan untuk mulai
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        </View>

        {/* Empty State untuk First Time User */}
        {products.length === 0 && (
          <View style={tw`px-6 mb-10`}>
            <Animated.View
              style={[tw`items-center py-10`, { opacity: fadeAnim }]}
            >
              <View
                style={[
                  tw`w-32 h-32 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full items-center justify-center mb-6`,
                  shadowStyles.medium,
                ]}
              >
                <Icon name="clipboard-text-outline" size={48} color="#ec4899" />
              </View>
              <Text
                style={tw`text-2xl font-bold text-neutral-800 mb-3 text-center`}
              >
                Selamat Datang di Rachel's Hand! ✨
              </Text>
              <Text
                style={tw`text-center text-neutral-600 text-sm mb-8 px-6 leading-6`}
              >
                Mulai kelola bisnis kuliner Anda dengan mudah. Tambahkan produk
                pertama Anda untuk mulai melacak penjualan, keuntungan, dan
                kesehatan bisnis.
              </Text>
              <TouchableOpacity
                style={[
                  tw`px-8 py-4 rounded-2xl flex-row items-center`,
                  shadowStyles.medium,
                  tw`bg-gradient-to-r from-primary-500 to-primary-600`,
                ]}
                onPress={() => navigation.navigate("AddProduct")}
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
                <Text style={tw`text-primary-500 font-medium text-sm`}>
                  Atau coba kalkulator modal dulu →
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        )}

        {/* Footer */}
        <View style={tw`px-6 pt-4 border-t border-neutral-200`}>
          <View style={tw`flex-row justify-between items-center`}>
            <View>
              <Text style={tw`text-xs text-neutral-500`}>
                Rachel's Hand v1.0
              </Text>
              <Text style={tw`text-xs text-neutral-400`}>
                Made with ❤️ for entrepreneurs
              </Text>
            </View>
            <View style={tw`flex-row items-center`}>
              <Icon name="shield-check-outline" size={14} color="#10b981" />
              <Text style={tw`text-xs text-success-600 ml-1`}>
                Data tersimpan lokal
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Floating Action Button untuk Add Sale */}
      {products.length > 0 && (
        <TouchableOpacity
          style={[
            tw`absolute bottom-6 right-6 w-16 h-16 rounded-full items-center justify-center`,
            shadowStyles.hard,
            tw`bg-gradient-to-br from-primary-500 to-primary-600`,
          ]}
          onPress={() => navigation.navigate("AddSale")}
        >
          <Icon name="cart-plus" size={24} color="white" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}
