// screens/ProductDetailScreen.tsx
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Alert,
  Share,
  Dimensions,
} from "react-native";
import { Snackbar, ProgressBar } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product, SaleRecord } from "../types";

const { width } = Dimensions.get("window");

export default function ProductDetailScreen({ navigation, route }: any) {
  const { productId } = route.params;

  // === STATE UTAMA ===
  const [product, setProduct] = useState<Product | null>(null);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Animasi
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  // === LOAD DATA ===
  useEffect(() => {
    loadData();
  }, [productId]);

  const loadData = async () => {
    try {
      setLoading(true);

      const [productsData, salesData] = await Promise.all([
        storage.getProducts(),
        storage.getSales(),
      ]);

      const foundProduct = productsData.find((p) => p.id === productId);
      if (foundProduct) {
        setProduct(foundProduct);

        // Filter sales for this product
        const productSales = salesData.filter((s) => s.productId === productId);
        setSales(productSales);

        // Animate in
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]).start();
      } else {
        showSnackbar("Produk tidak ditemukan");
        navigation.goBack();
      }
    } catch (error) {
      console.error("Error loading product:", error);
      showSnackbar("Gagal memuat data produk");
    } finally {
      setLoading(false);
    }
  };

  // === PERHITUNGAN ===
  const formatCurrency = (value: number): string => {
    if (!value || isNaN(value) || !isFinite(value)) return "0";
    return Math.round(value).toLocaleString("id-ID");
  };

  const totalUnitsSold = sales.reduce((sum, sale) => sum + sale.quantity, 0);
  const totalRevenue = (product?.sellingPrice || 0) * totalUnitsSold;
  const totalCost = (product?.costPerUnit || 0) * totalUnitsSold;
  const totalProfit = totalRevenue - totalCost;

  const salesProgress = product?.targetSales
    ? (totalUnitsSold / product.targetSales) * 100
    : 0;

  const monthlyTarget = product?.targetSales || 0;
  const daysInMonth = new Date(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    0,
  ).getDate();
  const dayOfMonth = new Date().getDate();

  const dailyTarget = Math.ceil(monthlyTarget / 30);
  const targetToDate = (monthlyTarget / daysInMonth) * dayOfMonth;
  const progressToTarget = (totalUnitsSold / targetToDate) * 100;

  // === FUNGSI UTAMA ===
  const handleEditProduct = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("AddProduct", {
      productId: product?.id,
      editMode: true,
    });
  };

  const handleDeleteProduct = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      await storage.deleteProduct(productId);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSnackbar("✅ Produk berhasil dihapus");

      setTimeout(() => {
        navigation.goBack();
      }, 1500);
    } catch (error) {
      console.error("Error deleting product:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showSnackbar("Gagal menghapus produk");
    }
  };

  const handleShareProduct = async () => {
    try {
      if (!product) return;

      const message =
        `📊 *${product.name}*\n\n` +
        `💵 Harga Jual: Rp ${formatCurrency(product.sellingPrice)}\n` +
        `💰 Modal: Rp ${formatCurrency(product.costPerUnit)}\n` +
        `📈 Margin: ${product.margin.toFixed(1)}%\n` +
        `🎯 Target Bulanan: ${product.targetSales} unit\n\n` +
        `_Dikelola dengan Rachel's Hand App_`;

      await Share.share({
        message,
        title: product.name,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleQuickSale = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("AddSale", { productId });
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  // === RENDER LOADING ===
  if (loading || !product) {
    return (
      <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
        <View style={tw`flex-1 justify-center items-center`}>
          <View
            style={tw`w-24 h-24 rounded-full bg-primary-50 items-center justify-center mb-4`}
          >
            <Icon
              name="loading"
              size={40}
              color={tw.color("primary-500")}
              style={{ transform: [{ rotate: "0deg" }] }}
            />
          </View>
          <Text style={tw`text-gray-500`}>Memuat data produk...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // === RENDER CATEGORY ICON ===
  const getCategoryIcon = () => {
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
      default: "tag-heart-outline",
    };
    return icons[product.category] || icons.default;
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
      <ScrollView
        style={tw`flex-1`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={tw`pb-6`}
      >
        {/* Header dengan Gradient */}
        <LinearGradient
          colors={[tw.color("primary-400")!, tw.color("primary-600")!]}
          style={tw`px-5 pt-14 pb-8 rounded-b-3xl`}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={tw`flex-row items-center justify-between mb-6`}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={tw`w-10 h-10 rounded-full bg-white/20 items-center justify-center`}
            >
              <Icon name="arrow-left" size={20} color="white" />
            </TouchableOpacity>

            <View style={tw`items-center`}>
              <Text style={tw`text-2xl font-bold text-white mb-1`}>
                Detail Produk
              </Text>
              <Text style={tw`text-primary-100 text-sm`}>
                {product.category}
              </Text>
            </View>

            <TouchableOpacity
              onPress={loadData}
              style={tw`w-10 h-10 rounded-full bg-white/20 items-center justify-center`}
            >
              <Icon name="refresh" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {/* Product Header Card */}
          <Animated.View
            style={[
              tw`bg-white/95 rounded-3xl p-5`,
              shadowStyles.medium,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={tw`flex-row items-center mb-4`}>
              <View
                style={tw`w-16 h-16 rounded-2xl bg-primary-50 items-center justify-center mr-4`}
              >
                <Icon
                  name={getCategoryIcon()}
                  size={30}
                  color={tw.color("primary-500")}
                />
              </View>

              <View style={tw`flex-1`}>
                <Text style={tw`text-xl font-bold text-gray-800 mb-1`}>
                  {product.name}
                </Text>
                <Text style={tw`text-gray-600`}>
                  Dibuat:{" "}
                  {new Date(product.createdAt).toLocaleDateString("id-ID")}
                </Text>
              </View>

              <View style={tw`items-end`}>
                <View
                  style={[
                    tw`px-3 py-1.5 rounded-full`,
                    product.margin >= 40
                      ? tw`bg-success-100`
                      : product.margin >= 25
                        ? tw`bg-warning-100`
                        : tw`bg-primary-100`,
                  ]}
                >
                  <Text
                    style={[
                      tw`text-sm font-bold`,
                      product.margin >= 40
                        ? tw`text-success-700`
                        : product.margin >= 25
                          ? tw`text-warning-700`
                          : tw`text-primary-700`,
                    ]}
                  >
                    {product.margin.toFixed(1)}%
                  </Text>
                </View>
                <Text style={tw`text-xs text-gray-500 mt-1`}>Margin</Text>
              </View>
            </View>

            {/* Quick Actions */}
            <View style={tw`flex-row gap-2`}>
              <TouchableOpacity
                onPress={handleEditProduct}
                style={[
                  tw`flex-1 py-3 rounded-xl items-center`,
                  shadowStyles.soft,
                  tw`bg-primary-500`,
                ]}
              >
                <Icon name="pencil" size={18} color="white" />
                <Text style={tw`text-white text-xs mt-1`}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleQuickSale}
                style={[
                  tw`flex-1 py-3 rounded-xl items-center`,
                  shadowStyles.soft,
                  tw`bg-success-500`,
                ]}
              >
                <Icon name="cart-plus" size={18} color="white" />
                <Text style={tw`text-white text-xs mt-1`}>Jual</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleShareProduct}
                style={[
                  tw`flex-1 py-3 rounded-xl items-center`,
                  shadowStyles.soft,
                  tw`bg-blue-500`,
                ]}
              >
                <Icon name="share-variant" size={18} color="white" />
                <Text style={tw`text-white text-xs mt-1`}>Share</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowDeleteConfirm(true)}
                style={[
                  tw`flex-1 py-3 rounded-xl items-center`,
                  shadowStyles.soft,
                  tw`bg-danger-500`,
                ]}
              >
                <Icon name="trash-can" size={18} color="white" />
                <Text style={tw`text-white text-xs mt-1`}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Content */}
        <View style={tw`px-5 -mt-4`}>
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [
                {
                  translateY: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            }}
          >
            {/* Price & Cost Card */}
            <View style={tw`mb-6`}>
              <View
                style={[
                  tw`rounded-2xl bg-white p-5`,
                  shadowStyles.medium,
                  tw`border border-gray-100`,
                ]}
              >
                <Text style={tw`text-lg font-semibold text-gray-800 mb-4`}>
                  Informasi Harga
                </Text>

                <View style={tw`gap-3`}>
                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-gray-700`}>Modal per Unit:</Text>
                    <Text style={tw`font-semibold text-gray-800`}>
                      Rp {formatCurrency(product.costPerUnit)}
                    </Text>
                  </View>

                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-gray-700`}>Harga Jual:</Text>
                    <Text style={tw`font-semibold text-primary-500`}>
                      Rp {formatCurrency(product.sellingPrice)}
                    </Text>
                  </View>

                  <View style={tw`h-px bg-gray-300 my-2`} />

                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-gray-700 font-semibold`}>
                      Profit per Unit:
                    </Text>
                    <Text style={tw`font-bold text-success-500`}>
                      Rp{" "}
                      {formatCurrency(
                        product.sellingPrice - product.costPerUnit,
                      )}
                    </Text>
                  </View>

                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-gray-700`}>Markup:</Text>
                    <Text style={tw`text-primary-500`}>
                      {businessCalculations
                        .calculateMarkup(
                          product.costPerUnit,
                          product.sellingPrice,
                        )
                        .toFixed(1)}
                      %
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Sales Performance */}
            <View style={tw`mb-6`}>
              <View
                style={[
                  tw`rounded-2xl bg-white p-5`,
                  shadowStyles.medium,
                  tw`border border-gray-100`,
                ]}
              >
                <Text style={tw`text-lg font-semibold text-gray-800 mb-4`}>
                  Performa Penjualan
                </Text>

                <View style={tw`gap-4`}>
                  {/* Units Sold */}
                  <View>
                    <View style={tw`flex-row justify-between mb-2`}>
                      <Text style={tw`text-gray-700`}>Unit Terjual:</Text>
                      <Text style={tw`font-semibold text-gray-800`}>
                        {totalUnitsSold} unit
                      </Text>
                    </View>

                    <View
                      style={tw`h-2 bg-gray-200 rounded-full overflow-hidden`}
                    >
                      <View
                        style={[
                          tw`h-full rounded-full`,
                          salesProgress >= 100
                            ? tw`bg-success-500`
                            : salesProgress >= 70
                              ? tw`bg-warning-500`
                              : tw`bg-primary-500`,
                          { width: `${Math.min(salesProgress, 100)}%` },
                        ]}
                      />
                    </View>

                    <Text style={tw`text-xs text-gray-500 mt-1`}>
                      {totalUnitsSold} / {product.targetSales} unit
                      {salesProgress >= 100 ? " 🎉 Target tercapai!" : ""}
                    </Text>
                  </View>

                  {/* Revenue & Profit */}
                  <View style={tw`flex-row gap-3`}>
                    <View style={[tw`flex-1 p-3 rounded-xl`, tw`bg-green-50`]}>
                      <Text style={tw`text-xs text-green-700 mb-1`}>
                        Total Pendapatan
                      </Text>
                      <Text style={tw`font-bold text-green-600`}>
                        Rp {formatCurrency(totalRevenue)}
                      </Text>
                    </View>

                    <View style={[tw`flex-1 p-3 rounded-xl`, tw`bg-blue-50`]}>
                      <Text style={tw`text-xs text-blue-700 mb-1`}>
                        Total Keuntungan
                      </Text>
                      <Text style={tw`font-bold text-blue-600`}>
                        Rp {formatCurrency(totalProfit)}
                      </Text>
                    </View>
                  </View>

                  {/* Monthly Target Progress */}
                  <View>
                    <Text style={tw`text-sm text-gray-700 mb-2`}>
                      Progress Target Bulanan ({dayOfMonth}/{daysInMonth} hari):
                    </Text>
                    <View
                      style={tw`h-2 bg-gray-200 rounded-full overflow-hidden`}
                    >
                      <View
                        style={[
                          tw`h-full rounded-full`,
                          progressToTarget >= 100
                            ? tw`bg-success-500`
                            : progressToTarget >= 70
                              ? tw`bg-warning-500`
                              : tw`bg-primary-500`,
                          { width: `${Math.min(progressToTarget, 100)}%` },
                        ]}
                      />
                    </View>
                    <Text style={tw`text-xs text-gray-500 mt-1`}>
                      Butuh {dailyTarget} unit/hari • {totalUnitsSold}/
                      {targetToDate} unit
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Notes */}
            {product.notes && (
              <View style={tw`mb-6`}>
                <View
                  style={[
                    tw`rounded-2xl bg-white p-5`,
                    shadowStyles.medium,
                    tw`border border-gray-100`,
                  ]}
                >
                  <Text style={tw`text-lg font-semibold text-gray-800 mb-4`}>
                    Catatan Produk
                  </Text>
                  <Text style={tw`text-gray-700 leading-6`}>
                    {product.notes}
                  </Text>
                </View>
              </View>
            )}

            {/* Recent Sales */}
            {sales.length > 0 && (
              <View style={tw`mb-6`}>
                <View
                  style={[
                    tw`rounded-2xl bg-white p-5`,
                    shadowStyles.medium,
                    tw`border border-gray-100`,
                  ]}
                >
                  <View style={tw`flex-row justify-between items-center mb-4`}>
                    <Text style={tw`text-lg font-semibold text-gray-800`}>
                      Riwayat Penjualan
                    </Text>
                    <Text style={tw`text-sm text-gray-500`}>
                      {sales.length} transaksi
                    </Text>
                  </View>

                  <ScrollView
                    style={tw`max-h-60`}
                    showsVerticalScrollIndicator={false}
                  >
                    {sales.slice(0, 10).map((sale, index) => (
                      <View
                        key={sale.id}
                        style={[
                          tw`flex-row items-center justify-between p-3 rounded-xl mb-2`,
                          tw`bg-gray-50`,
                          index === 0 && tw`border border-primary-200`,
                        ]}
                      >
                        <View>
                          <Text style={tw`text-sm text-gray-700`}>
                            {new Date(sale.date).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </Text>
                          {sale.notes && (
                            <Text style={tw`text-xs text-gray-500`}>
                              {sale.notes}
                            </Text>
                          )}
                        </View>

                        <View style={tw`items-end`}>
                          <Text style={tw`font-semibold text-gray-800`}>
                            {sale.quantity} unit
                          </Text>
                          <Text style={tw`text-xs text-green-600`}>
                            +Rp{" "}
                            {formatCurrency(
                              sale.quantity * product.sellingPrice,
                            )}
                          </Text>
                        </View>
                      </View>
                    ))}

                    {sales.length > 10 && (
                      <Text style={tw`text-center text-gray-500 text-sm mt-2`}>
                        ... dan {sales.length - 10} transaksi lainnya
                      </Text>
                    )}
                  </ScrollView>
                </View>
              </View>
            )}

            {/* Action Buttons */}
            <View style={tw`flex-row gap-3 mb-6`}>
              <TouchableOpacity
                style={[
                  tw`flex-1 py-3.5 rounded-xl flex-row justify-center items-center`,
                  shadowStyles.medium,
                  tw`bg-primary-500`,
                ]}
                onPress={handleQuickSale}
              >
                <Icon name="cart-plus" size={18} color="white" />
                <Text style={tw`text-white font-semibold ml-2`}>
                  Rekam Penjualan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  tw`w-14 rounded-xl items-center justify-center bg-white border border-gray-200`,
                  shadowStyles.soft,
                ]}
                onPress={handleShareProduct}
              >
                <Icon
                  name="share-variant"
                  size={20}
                  color={tw.color("gray-600")}
                />
              </TouchableOpacity>
            </View>

            {/* Last Updated */}
            <View style={tw`items-center pb-4`}>
              <Text style={tw`text-xs text-gray-400`}>
                Data diperbarui:{" "}
                {new Date().toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <View
          style={tw`absolute inset-0 bg-black/50 justify-center items-center`}
        >
          <View style={[tw`bg-white rounded-3xl p-6 mx-5`, shadowStyles.hard]}>
            <Text style={tw`text-xl font-bold text-gray-800 mb-2`}>
              Hapus Produk?
            </Text>
            <Text style={tw`text-gray-600 mb-6`}>
              Apakah Anda yakin ingin menghapus "{product.name}"?
              {sales.length > 0 &&
                ` (${sales.length} riwayat penjualan akan dihapus)`}
            </Text>

            <View style={tw`flex-row gap-3`}>
              <TouchableOpacity
                onPress={() => setShowDeleteConfirm(false)}
                style={[
                  tw`flex-1 py-3 rounded-xl items-center justify-center`,
                  shadowStyles.soft,
                  tw`bg-white border border-gray-200`,
                ]}
              >
                <Text style={tw`text-gray-800 font-semibold`}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDeleteProduct}
                style={[
                  tw`flex-1 py-3 rounded-xl items-center justify-center`,
                  shadowStyles.medium,
                  tw`bg-danger-500`,
                ]}
              >
                <Text style={tw`text-white font-semibold`}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
        style={[tw`bg-gray-800 rounded-xl mx-5 mb-20`, shadowStyles.medium]}
      >
        <Text style={tw`text-white`}>{snackbarMessage}</Text>
      </Snackbar>
    </SafeAreaView>
  );
}
