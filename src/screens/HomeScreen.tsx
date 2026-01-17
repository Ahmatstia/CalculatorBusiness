import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  RefreshControl,
  Text,
  TouchableOpacity,
} from "react-native";
import { Card, ProgressBar, Button, Surface, Title } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import {
  VictoryBar,
  VictoryChart,
  VictoryTheme,
  VictoryAxis,
} from "victory-native";

import { tw } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product, SaleRecord } from "../types";

export default function HomeScreen() {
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
      products.length, // Simplified inventory turnover
      businessStats.totalProfit > 0,
      salesTrend,
    );
  };

  const healthScore = calculateBusinessHealth();

  const getHealthColor = (score: number) => {
    if (score >= 80) return "rachel-green";
    if (score >= 60) return "rachel-yellow";
    return "rachel-pink";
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
    .slice(0, 5);

  const chartData = topProducts.map((product) => {
    const productSales = sales.filter((s) => s.productId === product.id);
    const totalQuantity = productSales.reduce((sum, s) => sum + s.quantity, 0);
    return {
      product:
        product.name.substring(0, 10) + (product.name.length > 10 ? "..." : ""),
      sales: totalQuantity,
      profit: (product.sellingPrice - product.costPerUnit) * totalQuantity,
    };
  });

  return (
    <ScrollView
      style={tw`flex-1 bg-gray-50`}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={tw`pt-4 pb-6 px-4 bg-white shadow-sm`}>
        <View style={tw`flex-row justify-between items-center mb-2`}>
          <View>
            <Text style={tw`text-2xl font-bold text-rachel-purple`}>
              Rachel's Hand
            </Text>
            <Text style={tw`text-gray-500`}>Business Dashboard</Text>
          </View>
          <Icon name="heart" size={28} color="#FF2D55" />
        </View>
      </View>

      {/* Business Health Score */}
      <Surface style={tw`m-4 p-4 rounded-2xl shadow-md`}>
        <View style={tw`flex-row justify-between items-center mb-2`}>
          <Text style={tw`text-lg font-bold text-gray-800`}>
            Business Health
          </Text>
          <Text style={tw`text-sm text-gray-500`}>Updated just now</Text>
        </View>

        <View style={tw`items-center my-4`}>
          <View style={tw`relative`}>
            <VictoryChart
              theme={VictoryTheme.material}
              width={300}
              height={200}
              domain={{ y: [0, 100] }}
            >
              <VictoryBar
                data={[{ x: "Health", y: healthScore }]}
                style={{
                  data: { fill: tw.color(getHealthColor(healthScore)) },
                }}
                cornerRadius={{ top: 10 }}
                barWidth={60}
              />
              <VictoryAxis
                style={{
                  axis: { stroke: "transparent" },
                  tickLabels: { fill: "transparent" },
                }}
              />
            </VictoryChart>
            <View style={tw`absolute inset-0 justify-center items-center`}>
              <Text style={tw`text-4xl font-bold`}>
                {Math.round(healthScore)}
              </Text>
              <Text style={tw`text-gray-500`}>Score</Text>
            </View>
          </View>

          <Text style={tw`text-center mt-2 text-gray-600`}>
            {healthScore >= 80
              ? "Excellent! Business is very healthy"
              : healthScore >= 60
                ? "Good! Some areas need attention"
                : "Needs improvement. Focus on margins & sales"}
          </Text>
        </View>
      </Surface>

      {/* Quick Stats Cards */}
      <View style={tw`px-4 flex-row flex-wrap justify-between`}>
        <Card style={tw`mb-4 w-[48%]`}>
          <Card.Content style={tw`items-center`}>
            <Icon name="cash" size={32} color="#7B61FF" />
            <Text style={tw`text-lg font-bold mt-2`}>
              Rp {businessStats.totalCapital.toLocaleString("id-ID")}
            </Text>
            <Text style={tw`text-gray-500 text-center`}>Total Capital</Text>
          </Card.Content>
        </Card>

        <Card style={tw`mb-4 w-[48%]`}>
          <Card.Content style={tw`items-center`}>
            <Icon name="trending-up" size={32} color="#4CD964" />
            <Text style={tw`text-lg font-bold mt-2`}>
              Rp {businessStats.totalRevenue.toLocaleString("id-ID")}
            </Text>
            <Text style={tw`text-gray-500 text-center`}>Revenue</Text>
          </Card.Content>
        </Card>

        <Card style={tw`w-[48%]`}>
          <Card.Content style={tw`items-center`}>
            <Icon name="account-cash" size={32} color="#FF9500" />
            <Text style={tw`text-lg font-bold mt-2`}>
              Rp {businessStats.totalProfit.toLocaleString("id-ID")}
            </Text>
            <Text style={tw`text-gray-500 text-center`}>Profit</Text>
          </Card.Content>
        </Card>

        <Card style={tw`w-[48%]`}>
          <Card.Content style={tw`items-center`}>
            <Icon name="package-variant" size={32} color="#5AC8FA" />
            <Text style={tw`text-lg font-bold mt-2`}>
              {businessStats.productsCount}
            </Text>
            <Text style={tw`text-gray-500 text-center`}>Products</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Today's Target */}
      <Surface style={tw`m-4 p-4 rounded-2xl shadow-md`}>
        <Text style={tw`text-lg font-bold mb-2`}>Today's Target Progress</Text>
        <View style={tw`flex-row justify-between mb-1`}>
          <Text style={tw`text-gray-600`}>
            Rp {dailyProgress.revenueToDate.toLocaleString("id-ID")}
          </Text>
          <Text style={tw`text-gray-600`}>
            Target: Rp {dailyProgress.targetToDate.toLocaleString("id-ID")}
          </Text>
        </View>
        <ProgressBar
          progress={dailyProgress.progress}
          color={dailyProgress.progress >= 1 ? "#4CD964" : "#FF9500"}
          style={tw`h-3 rounded-full`}
        />
        <View style={tw`flex-row justify-between mt-2`}>
          <Text style={tw`text-sm text-gray-500`}>
            {Math.round(dailyProgress.progress * 100)}% Completed
          </Text>
          {dailyProgress.progress < 1 && (
            <Text style={tw`text-sm text-rachel-pink`}>
              Rp{" "}
              {Math.max(
                0,
                dailyProgress.targetToDate - dailyProgress.revenueToDate,
              ).toLocaleString("id-ID")}{" "}
              to go
            </Text>
          )}
        </View>
      </Surface>

      {/* Top Products Chart */}
      {chartData.length > 0 && (
        <Surface style={tw`m-4 p-4 rounded-2xl shadow-md`}>
          <Text style={tw`text-lg font-bold mb-4`}>Top Selling Products</Text>
          <VictoryChart
            theme={VictoryTheme.material}
            width={350}
            height={250}
            domainPadding={{ x: 20 }}
          >
            <VictoryBar
              data={chartData}
              x="product"
              y="sales"
              style={{
                data: { fill: tw.color("rachel-purple") },
              }}
              barWidth={25}
              cornerRadius={{ top: 5 }}
            />
            <VictoryAxis
              style={{
                axis: { stroke: "#ccc" },
                tickLabels: { fontSize: 10, padding: 5 },
              }}
            />
            <VictoryAxis
              dependentAxis
              style={{
                axis: { stroke: "#ccc" },
                tickLabels: { fontSize: 10 },
              }}
            />
          </VictoryChart>
        </Surface>
      )}

      {/* Product List with Margins */}
      <Surface style={tw`m-4 p-4 rounded-2xl shadow-md`}>
        <View style={tw`flex-row justify-between items-center mb-4`}>
          <Text style={tw`text-lg font-bold`}>Product List</Text>
          <Text style={tw`text-gray-500`}>{products.length} items</Text>
        </View>

        {products.slice(0, 3).map((product) => {
          const productSales = sales.filter((s) => s.productId === product.id);
          const totalSold = productSales.reduce(
            (sum, s) => sum + s.quantity,
            0,
          );

          return (
            <Card key={product.id} style={tw`mb-3`}>
              <Card.Content>
                <View style={tw`flex-row justify-between items-center`}>
                  <View>
                    <Text style={tw`font-bold`}>{product.name}</Text>
                    <Text style={tw`text-gray-500 text-sm`}>
                      Sold: {totalSold} units
                    </Text>
                  </View>
                  <View style={tw`items-end`}>
                    <View
                      style={tw.style(
                        `px-3 py-1 rounded-full`,
                        product.margin >= 50
                          ? "bg-rachel-green/20"
                          : product.margin >= 30
                            ? "bg-rachel-yellow/20"
                            : "bg-rachel-pink/20",
                      )}
                    >
                      <Text
                        style={tw.style(
                          `font-bold`,
                          product.margin >= 50
                            ? "text-rachel-green"
                            : product.margin >= 30
                              ? "text-rachel-yellow"
                              : "text-rachel-pink",
                        )}
                      >
                        {product.margin.toFixed(1)}% Margin
                      </Text>
                    </View>
                    <Text style={tw`text-gray-600 mt-1`}>
                      Rp {product.sellingPrice.toLocaleString("id-ID")}
                    </Text>
                  </View>
                </View>
              </Card.Content>
            </Card>
          );
        })}

        {products.length > 3 && (
          <TouchableOpacity style={tw`items-center mt-2`}>
            <Text style={tw`text-rachel-purple font-bold`}>
              View all {products.length - 3} more products
            </Text>
          </TouchableOpacity>
        )}
      </Surface>

      {/* Empty State */}
      {products.length === 0 && (
        <View style={tw`m-8 p-8 items-center`}>
          <Icon name="clipboard-text-outline" size={64} color="#ccc" />
          <Text style={tw`text-xl font-bold mt-4 text-gray-500`}>
            No Products Yet
          </Text>
          <Text style={tw`text-center text-gray-500 mt-2`}>
            Add your first product to start tracking your business
          </Text>
          <Button
            mode="contained"
            style={tw`mt-4`}
            buttonColor="#7B61FF"
            onPress={() => {}}
          >
            Add First Product
          </Button>
        </View>
      )}
    </ScrollView>
  );
}
