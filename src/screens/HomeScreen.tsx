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
} from "react-native";
import { ProgressBar } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import {
  VictoryBar,
  VictoryChart,
  VictoryTheme,
  VictoryAxis,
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

  const getHealthColor = () => {
    if (healthScore >= 80) return "#22c55e";
    if (healthScore >= 60) return "#f59e0b";
    return "#ef4444";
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
    };
  });

  const formatCurrency = (amount: number) => {
    return `Rp ${amount.toLocaleString("id-ID")}`;
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-white`}>
      <ScrollView
        style={tw`flex-1`}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#ec4899"]}
            tintColor="#ec4899"
          />
        }
      >
        {/* Header Minimalis */}
        <View style={tw`px-6 pt-8 pb-4`}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={tw`flex-row justify-between items-center`}>
              <View>
                <Text style={tw`text-2xl font-bold text-primary-800`}>
                  Rachel's Hand
                </Text>
                <Text style={tw`text-primary-400 text-sm mt-1`}>
                  Business Dashboard
                </Text>
              </View>
              <TouchableOpacity
                style={tw`p-2`}
                onPress={() => navigation.navigate("Settings")}
              >
                <Icon name="cog-outline" size={24} color="#9ca3af" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>

        {/* Business Health Score Minimalis */}
        <View style={tw`px-6 mb-6`}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={tw`flex-row items-center justify-between mb-2`}>
              <Text style={tw`text-sm font-medium text-primary-700`}>
                Business Health
              </Text>
              <View
                style={[
                  tw`px-3 py-1 rounded-full`,
                  healthScore >= 80
                    ? tw`bg-success-100`
                    : healthScore >= 60
                      ? tw`bg-warning-100`
                      : tw`bg-danger-100`,
                ]}
              >
                <Text
                  style={[
                    tw`text-xs font-bold`,
                    healthScore >= 80
                      ? tw`text-success-700`
                      : healthScore >= 60
                        ? tw`text-warning-700`
                        : tw`text-danger-700`,
                  ]}
                >
                  {healthScore >= 80
                    ? "Excellent"
                    : healthScore >= 60
                      ? "Good"
                      : "Needs Work"}
                </Text>
              </View>
            </View>

            <View
              style={tw`relative h-2 bg-primary-100 rounded-full overflow-hidden`}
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

            <View style={tw`flex-row justify-between mt-1`}>
              <Text style={tw`text-xs text-primary-500`}>0</Text>
              <Text style={tw`text-sm font-bold text-primary-800`}>
                {Math.round(healthScore)}
              </Text>
              <Text style={tw`text-xs text-primary-500`}>100</Text>
            </View>
          </Animated.View>
        </View>

        {/* Quick Stats Grid Minimalis */}
        <View style={tw`px-6 mb-6`}>
          <Animated.View
            style={[
              tw`flex-row flex-wrap justify-between`,
              { opacity: fadeAnim },
            ]}
          >
            {[
              {
                icon: "wallet-outline",
                label: "Capital",
                value: formatCurrency(businessStats.totalCapital),
                color: "#8b5cf6",
              },
              {
                icon: "trending-up",
                label: "Revenue",
                value: formatCurrency(businessStats.totalRevenue),
                color: "#22c55e",
              },
              {
                icon: "cash",
                label: "Profit",
                value: formatCurrency(businessStats.totalProfit),
                color: "#f59e0b",
              },
              {
                icon: "package-variant",
                label: "Products",
                value: businessStats.productsCount.toString(),
                color: "#3b82f6",
              },
            ].map((stat, index) => (
              <View key={index} style={tw`w-[48%] mb-3`}>
                <View
                  style={tw`bg-white p-4 rounded-xl border border-primary-100`}
                >
                  <View style={tw`flex-row items-center mb-2`}>
                    <View
                      style={[
                        tw`w-8 h-8 rounded-lg items-center justify-center mr-2`,
                        { backgroundColor: stat.color + "15" },
                      ]}
                    >
                      <Icon name={stat.icon} size={16} color={stat.color} />
                    </View>
                    <Text style={tw`text-sm font-medium text-primary-700`}>
                      {stat.label}
                    </Text>
                  </View>
                  <Text style={tw`text-lg font-bold text-primary-900`}>
                    {stat.value}
                  </Text>
                </View>
              </View>
            ))}
          </Animated.View>
        </View>

        {/* Monthly Target Minimalis */}
        <View style={tw`px-6 mb-6`}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={tw`bg-white p-5 rounded-xl border border-primary-100`}>
              <View style={tw`flex-row justify-between items-center mb-3`}>
                <Text style={tw`text-base font-bold text-primary-800`}>
                  Monthly Target
                </Text>
                <Text style={tw`text-primary-600 font-medium`}>
                  {Math.round(dailyProgress.progress * 100)}%
                </Text>
              </View>

              <ProgressBar
                progress={dailyProgress.progress}
                color={dailyProgress.progress >= 1 ? "#22c55e" : "#ec4899"}
                style={tw`h-2 rounded-full mb-3`}
              />

              <View style={tw`flex-row justify-between`}>
                <View>
                  <Text style={tw`text-xs text-primary-500`}>Collected</Text>
                  <Text style={tw`text-base font-bold text-primary-900`}>
                    {formatCurrency(dailyProgress.revenueToDate)}
                  </Text>
                </View>
                <View style={tw`items-end`}>
                  <Text style={tw`text-xs text-primary-500`}>Target</Text>
                  <Text style={tw`text-base font-bold text-primary-900`}>
                    {formatCurrency(dailyProgress.targetToDate)}
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* Top Products Chart Minimalis */}
        {chartData.length > 0 && (
          <View style={tw`px-6 mb-6`}>
            <Animated.View style={{ opacity: fadeAnim }}>
              <View
                style={tw`bg-white p-5 rounded-xl border border-primary-100`}
              >
                <View style={tw`flex-row justify-between items-center mb-4`}>
                  <Text style={tw`text-base font-bold text-primary-800`}>
                    Top Products
                  </Text>
                  <TouchableOpacity
                    style={tw`p-1`}
                    onPress={() => navigation.navigate("Products")}
                  >
                    <Icon name="chevron-right" size={20} color="#9ca3af" />
                  </TouchableOpacity>
                </View>

                <VictoryChart
                  theme={VictoryTheme.material}
                  width={width - 48}
                  height={180}
                  domainPadding={{ x: 20 }}
                  padding={{ top: 10, bottom: 40, left: 40, right: 10 }}
                >
                  <VictoryBar
                    data={chartData}
                    style={{
                      data: {
                        fill: "#ec4899",
                      },
                    }}
                    barWidth={20}
                    cornerRadius={{ top: 4 }}
                  />
                  <VictoryAxis
                    style={{
                      axis: { stroke: "#e5e5e5" },
                      tickLabels: {
                        fontSize: 9,
                        padding: 5,
                        fill: "#737373",
                      },
                    }}
                  />
                  <VictoryAxis
                    dependentAxis
                    style={{
                      axis: { stroke: "#e5e5e5" },
                      tickLabels: {
                        fontSize: 9,
                        padding: 5,
                        fill: "#737373",
                      },
                    }}
                  />
                </VictoryChart>
              </View>
            </Animated.View>
          </View>
        )}

        {/* Recent Products Minimalis */}
        {products.length > 0 && (
          <View style={tw`px-6 mb-6`}>
            <Animated.View style={{ opacity: fadeAnim }}>
              <View
                style={tw`bg-white p-5 rounded-xl border border-primary-100`}
              >
                <View style={tw`flex-row justify-between items-center mb-4`}>
                  <Text style={tw`text-base font-bold text-primary-800`}>
                    Recent Products
                  </Text>
                  <Text style={tw`text-sm text-primary-500`}>
                    {products.length} items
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
                      style={tw`flex-row items-center py-3 border-b border-primary-100 last:border-b-0`}
                      onPress={() =>
                        navigation.navigate("ProductDetail", {
                          productId: product.id,
                        })
                      }
                    >
                      <View
                        style={tw`w-10 h-10 bg-primary-100 rounded-lg items-center justify-center mr-3`}
                      >
                        <Icon name="tag-outline" size={18} color="#ec4899" />
                      </View>
                      <View style={tw`flex-1`}>
                        <Text style={tw`font-medium text-primary-900 mb-1`}>
                          {product.name}
                        </Text>
                        <Text style={tw`text-xs text-primary-500`}>
                          Sold: {totalSold} units
                        </Text>
                      </View>
                      <View style={tw`items-end`}>
                        <View
                          style={[
                            tw`px-2 py-1 rounded-full`,
                            product.margin >= 40
                              ? tw`bg-success-100`
                              : product.margin >= 20
                                ? tw`bg-warning-100`
                                : tw`bg-danger-100`,
                          ]}
                        >
                          <Text
                            style={[
                              tw`text-xs font-medium`,
                              product.margin >= 40
                                ? tw`text-success-700`
                                : product.margin >= 20
                                  ? tw`text-warning-700`
                                  : tw`text-danger-700`,
                            ]}
                          >
                            {product.margin.toFixed(0)}%
                          </Text>
                        </View>
                        <Text
                          style={tw`text-sm font-medium text-primary-900 mt-1`}
                        >
                          {formatCurrency(product.sellingPrice)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {products.length > 3 && (
                  <TouchableOpacity
                    style={tw`mt-4 pt-3 border-t border-primary-100 items-center`}
                    onPress={() => navigation.navigate("Products")}
                  >
                    <Text style={tw`text-primary-600 font-medium text-sm`}>
                      View all {products.length - 3} more products
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
          </View>
        )}

        {/* Quick Actions Minimalis */}
        <View style={tw`px-6 mb-10`}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={tw`bg-white p-5 rounded-xl border border-primary-100`}>
              <Text style={tw`text-base font-bold text-primary-800 mb-4`}>
                Quick Actions
              </Text>
              <View style={tw`flex-row flex-wrap justify-between`}>
                {[
                  {
                    icon: "plus",
                    label: "Add Product",
                    color: "#ec4899",
                    screen: "AddProduct",
                  },
                  {
                    icon: "cart",
                    label: "New Sale",
                    color: "#22c55e",
                    screen: "AddSale",
                  },
                  {
                    icon: "chart-bar",
                    label: "Analytics",
                    color: "#3b82f6",
                    screen: "Analytics",
                  },
                  {
                    icon: "calculator",
                    label: "Calculator",
                    color: "#f59e0b",
                    screen: "Calculator",
                  },
                ].map((action, index) => (
                  <TouchableOpacity
                    key={index}
                    style={tw`w-[48%] mb-3`}
                    onPress={() => navigation.navigate(action.screen)}
                  >
                    <View style={tw`items-center py-3`}>
                      <View
                        style={[
                          tw`w-12 h-12 rounded-full items-center justify-center mb-2`,
                          { backgroundColor: action.color + "15" },
                        ]}
                      >
                        <Icon
                          name={action.icon}
                          size={20}
                          color={action.color}
                        />
                      </View>
                      <Text
                        style={[
                          tw`text-xs font-medium text-center`,
                          { color: action.color },
                        ]}
                      >
                        {action.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Animated.View>
        </View>

        {/* Empty State Minimalis */}
        {products.length === 0 && (
          <View style={tw`px-6 mb-10`}>
            <Animated.View
              style={[tw`items-center py-8`, { opacity: fadeAnim }]}
            >
              <View
                style={tw`w-24 h-24 bg-primary-100 rounded-full items-center justify-center mb-4`}
              >
                <Icon name="clipboard-text-outline" size={40} color="#ec4899" />
              </View>
              <Text style={tw`text-xl font-bold text-primary-800 mb-2`}>
                Welcome to Rachel's Hand
              </Text>
              <Text style={tw`text-center text-primary-600 text-sm mb-6 px-4`}>
                Start by adding your first product to track sales and profits
              </Text>
              <TouchableOpacity
                style={tw`bg-primary-500 rounded-xl px-6 py-3`}
                onPress={() => navigation.navigate("AddProduct")}
              >
                <Text style={tw`text-white font-bold`}>Add First Product</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        )}

        {/* Footer Minimalis */}
        <View style={tw`py-4 items-center`}>
          <Text style={tw`text-xs text-primary-400`}>Rachel's Hand v1.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
