import React, { useState, useEffect, useRef } from "react";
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
  VictoryAxis,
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
          style={tw`px-5 pt-14 pb-8 rounded-b-3xl`}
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
        <View style={tw`px-5 -mt-4 mb-6`}>
          <Animated.View
            style={[
              tw`flex-row flex-wrap justify-between`,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {[
              {
                icon: "wallet-outline",
                label: "Total Modal",
                value: businessStats.totalCapital,
                color: tw.color("violet-500")!,
                bgColor: "bg-violet-50",
                textColor: "text-violet-700",
              },
              {
                icon: "trending-up",
                label: "Pendapatan",
                value: businessStats.totalRevenue,
                color: tw.color("success-500")!,
                bgColor: "bg-green-50",
                textColor: "text-green-700",
              },
              {
                icon: "cash-multiple",
                label: "Keuntungan",
                value: businessStats.totalProfit,
                color: tw.color("warning-500")!,
                bgColor: "bg-yellow-50",
                textColor: "text-yellow-700",
              },
              {
                icon: "package-variant",
                label: "Produk",
                value: businessStats.productsCount,
                color: tw.color("info-500")!,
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
                activeOpacity={0.7}
              >
                <View
                  style={[
                    tw`p-4 rounded-2xl`,
                    shadowStyles.soft,
                    tw`${stat.bgColor} border border-white`,
                  ]}
                >
                  <View style={tw`flex-row items-center mb-3`}>
                    <View
                      style={[
                        tw`w-10 h-10 rounded-xl items-center justify-center mr-3`,
                        { backgroundColor: `${stat.color}15` },
                      ]}
                    >
                      <Icon name={stat.icon} size={20} color={stat.color} />
                    </View>
                    <Text style={tw`text-sm font-semibold ${stat.textColor}`}>
                      {stat.label}
                    </Text>
                  </View>
                  <Text style={tw`text-xl font-bold text-gray-800 mb-1`}>
                    {index === 3
                      ? stat.value.toString()
                      : formatCompactCurrency(stat.value)}
                  </Text>
                  <Text style={tw`text-xs text-gray-500`}>
                    {index !== 3 && formatCurrency(stat.value)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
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
            <View
              style={[
                tw`bg-white p-5 rounded-3xl`,
                shadowStyles.medium,
                tw`border border-gray-100`,
              ]}
            >
              <View style={tw`flex-row justify-between items-center mb-4`}>
                <View>
                  <Text style={tw`text-lg font-bold text-gray-800`}>
                    Target Bulanan
                  </Text>
                  <Text style={tw`text-sm text-gray-500`}>
                    {dailyProgress.remainingDays} hari tersisa
                  </Text>
                </View>
                <View style={tw`items-end`}>
                  <Text style={tw`text-2xl font-bold text-primary-500`}>
                    {Math.round(dailyProgress.progress * 100)}%
                  </Text>
                  <Text style={tw`text-xs text-gray-500`}>Terpenuhi</Text>
                </View>
              </View>

              <ProgressBar
                progress={dailyProgress.progress}
                color={
                  dailyProgress.progress >= 1
                    ? tw.color("success-500")!
                    : tw.color("primary-500")!
                }
                style={tw`h-3 rounded-full mb-4 bg-gray-100`}
              />

              <View style={tw`flex-row justify-between items-center`}>
                <View>
                  <Text style={tw`text-xs text-gray-500`}>Terkumpul</Text>
                  <Text style={tw`text-base font-bold text-gray-800`}>
                    {formatCompactCurrency(dailyProgress.revenueToDate)}
                  </Text>
                </View>
                <Icon
                  name="arrow-right"
                  size={20}
                  color={tw.color("gray-400")!}
                />
                <View style={tw`items-end`}>
                  <Text style={tw`text-xs text-gray-500`}>Target</Text>
                  <Text style={tw`text-base font-bold text-gray-800`}>
                    {formatCompactCurrency(dailyProgress.targetToDate)}
                  </Text>
                </View>
              </View>

              {dailyProgress.progress < 1 && (
                <View
                  style={tw`mt-4 p-3 bg-yellow-50 rounded-xl border border-yellow-100`}
                >
                  <View style={tw`flex-row items-center`}>
                    <Icon
                      name="lightbulb-on-outline"
                      size={16}
                      color={tw.color("yellow-700")!}
                    />
                    <Text
                      style={tw`text-xs text-yellow-800 font-semibold ml-2`}
                    >
                      Perlu{" "}
                      {formatCompactCurrency(
                        dailyProgress.targetToDate -
                          dailyProgress.revenueToDate,
                      )}{" "}
                      lagi
                    </Text>
                  </View>
                  <Text style={tw`text-xs text-gray-600 mt-1`}>
                    Rata-rata{" "}
                    {formatCompactCurrency(
                      (dailyProgress.targetToDate -
                        dailyProgress.revenueToDate) /
                        Math.max(dailyProgress.remainingDays, 1),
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
          <View style={tw`px-5 mb-6`}>
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }}
            >
              <View
                style={[
                  tw`bg-white p-5 rounded-3xl`,
                  shadowStyles.medium,
                  tw`border border-gray-100`,
                ]}
              >
                <View style={tw`flex-row justify-between items-center mb-4`}>
                  <Text style={tw`text-lg font-bold text-gray-800`}>
                    Produk Terlaris
                  </Text>
                  <TouchableOpacity
                    style={tw`flex-row items-center`}
                    onPress={() => navigation.navigate("Products")}
                  >
                    <Text
                      style={tw`text-primary-500 text-sm font-semibold mr-1`}
                    >
                      Lihat Semua
                    </Text>
                    <Icon
                      name="chevron-right"
                      size={16}
                      color={tw.color("primary-500")!}
                    />
                  </TouchableOpacity>
                </View>

                <VictoryChart
                  theme={VictoryTheme.material}
                  width={width - 40}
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
                            ? tw.color("primary-500")!
                            : tw.color("primary-200")!,
                        width: 28,
                      },
                    }}
                    cornerRadius={{ top: 8 }}
                    animate={{
                      duration: 800,
                      onLoad: { duration: 500 },
                    }}
                  />
                  <VictoryAxis
                    style={{
                      axis: { stroke: tw.color("gray-200")! },
                      tickLabels: {
                        fontSize: 11,
                        padding: 10,
                        fill: tw.color("gray-600")!,
                        fontWeight: "500",
                      },
                    }}
                    tickFormat={(tick, index) =>
                      chartData[index]?.label || tick
                    }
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
                    }}
                    tickFormat={(tick) => `${tick} unit`}
                  />
                </VictoryChart>

                <View style={tw`mt-4 flex-row flex-wrap gap-3`}>
                  {chartData.map((item, index) => (
                    <View key={index} style={tw`flex-row items-center`}>
                      <View
                        style={[
                          tw`w-3 h-3 rounded-full mr-2`,
                          item.y === Math.max(...chartData.map((d) => d.y))
                            ? tw`bg-primary-500`
                            : tw`bg-primary-300`,
                        ]}
                      />
                      <Text style={tw`text-xs text-gray-600 font-medium`}>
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
          <View style={tw`px-5 mb-6`}>
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }}
            >
              <View
                style={[
                  tw`bg-white p-5 rounded-3xl`,
                  shadowStyles.medium,
                  tw`border border-gray-100`,
                ]}
              >
                <View style={tw`flex-row justify-between items-center mb-4`}>
                  <Text style={tw`text-lg font-bold text-gray-800`}>
                    Produk Terbaru
                  </Text>
                  <Text style={tw`text-sm text-gray-500`}>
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
                      style={tw`flex-row items-center py-4 border-b border-gray-100 last:border-b-0`}
                      onPress={() =>
                        navigation.navigate("ProductDetail", {
                          productId: product.id,
                        })
                      }
                      activeOpacity={0.7}
                    >
                      <View
                        style={tw`w-12 h-12 bg-primary-50 rounded-2xl items-center justify-center mr-4`}
                      >
                        <Icon
                          name={getProductIcon(product.category)}
                          size={22}
                          color={tw.color("primary-500")!}
                        />
                      </View>
                      <View style={tw`flex-1`}>
                        <Text
                          style={tw`font-semibold text-gray-800 mb-1`}
                          numberOfLines={1}
                        >
                          {product.name}
                        </Text>
                        <View style={tw`flex-row items-center`}>
                          <View style={tw`flex-row items-center mr-4`}>
                            <Icon
                              name="chart-bar"
                              size={14}
                              color={tw.color("gray-500")!}
                            />
                            <Text style={tw`text-xs text-gray-600 ml-1`}>
                              {totalSold} terjual
                            </Text>
                          </View>
                          <View style={tw`flex-row items-center`}>
                            <Icon
                              name="tag-outline"
                              size={14}
                              color={tw.color("gray-500")!}
                            />
                            <Text style={tw`text-xs text-gray-600 ml-1`}>
                              {formatCompactCurrency(product.sellingPrice)}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <View style={tw`items-end`}>
                        <View
                          style={[
                            tw`px-3 py-1.5 rounded-full`,
                            product.margin >= 40
                              ? tw`bg-success-100 border border-success-200`
                              : product.margin >= 25
                                ? tw`bg-warning-100 border border-warning-200`
                                : tw`bg-danger-100 border border-danger-200`,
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
                            {product.margin.toFixed(0)}%
                          </Text>
                        </View>
                        <Text style={tw`text-xs text-gray-500 mt-2`}>
                          Modal: {formatCompactCurrency(product.costPerUnit)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {products.length > 3 && (
                  <TouchableOpacity
                    style={tw`mt-4 pt-4 border-t border-gray-100 flex-row items-center justify-center`}
                    onPress={() => navigation.navigate("Products")}
                  >
                    <Text
                      style={tw`text-primary-500 font-semibold text-sm mr-1`}
                    >
                      Lihat {products.length - 3} produk lainnya
                    </Text>
                    <Icon
                      name="chevron-right"
                      size={16}
                      color={tw.color("primary-500")!}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={tw`px-5 mb-8`}>
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <Text style={tw`text-lg font-bold text-gray-800 mb-4`}>
              Aksi Cepat
            </Text>
            <View style={tw`flex-row flex-wrap justify-between`}>
              {[
                {
                  icon: "plus-circle",
                  label: "Tambah Produk",
                  color: tw.color("primary-500")!,
                  screen: "AddProduct",
                  bgColor: "bg-primary-50",
                },
                {
                  icon: "cart-plus",
                  label: "Catat Penjualan",
                  color: tw.color("success-500")!,
                  screen: "AddSale",
                  bgColor: "bg-success-50",
                },
                {
                  icon: "chart-line",
                  label: "Analisis",
                  color: tw.color("info-500")!,
                  screen: "Analytics",
                  bgColor: "bg-blue-50",
                },
                {
                  icon: "calculator-variant",
                  label: "Kalkulator",
                  color: tw.color("warning-500")!,
                  screen: "Calculator",
                  bgColor: "bg-yellow-50",
                },
              ].map((action, index) => (
                <TouchableOpacity
                  key={index}
                  style={tw`w-[48%] mb-3`}
                  onPress={() => navigation.navigate(action.screen)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      tw`p-4 rounded-2xl items-center`,
                      shadowStyles.soft,
                      tw`${action.bgColor} border border-white`,
                    ]}
                  >
                    <View
                      style={[
                        tw`w-14 h-14 rounded-full items-center justify-center mb-3`,
                        { backgroundColor: `${action.color}20` },
                      ]}
                    >
                      <Icon name={action.icon} size={26} color={action.color} />
                    </View>
                    <Text
                      style={tw`text-center font-semibold text-gray-800 mb-1`}
                    >
                      {action.label}
                    </Text>
                    <Text style={tw`text-xs text-center text-gray-500`}>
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

        {/* Footer */}
        <View style={tw`px-5 pt-4 border-t border-gray-200`}>
          <View style={tw`flex-row justify-between items-center`}>
            <View>
              <Text style={tw`text-xs text-gray-500`}>Rachel's Hand v1.0</Text>
              <Text style={tw`text-xs text-gray-400`}>
                Made with ❤️ for entrepreneurs
              </Text>
            </View>
            <View style={tw`flex-row items-center`}>
              <Icon
                name="shield-check-outline"
                size={14}
                color={tw.color("success-500")!}
              />
              <Text style={tw`text-xs text-green-600 ml-1`}>
                Data tersimpan lokal
              </Text>
            </View>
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
            onPress={() => navigation.navigate("AddSale")}
            activeOpacity={0.8}
          >
            <Icon name="cart-plus" size={26} color="white" />
          </TouchableOpacity>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
