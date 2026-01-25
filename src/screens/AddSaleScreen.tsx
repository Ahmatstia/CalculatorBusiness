// screens/AddSaleScreen.tsx
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Animated,
  Dimensions,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Snackbar, Modal, Portal } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product, SaleRecord } from "../types";

const { width } = Dimensions.get("window");

// Fungsi generate ID
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export default function AddSaleScreen({ navigation, route }: any) {
  // === STATE UTAMA ===
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("1");
  const [date, setDate] = useState<Date>(new Date());
  const [notes, setNotes] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");

  // === STATE UI ===
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);

  // Animasi
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // === LOAD DATA ===
  useEffect(() => {
    loadProducts();

    // Animate in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const loadProducts = async () => {
    try {
      const productsData = await storage.getProducts();
      setProducts(productsData);

      if (productsData.length > 0) {
        // Auto select first product
        setSelectedProductId(productsData[0].id);

        // Pre-fill from route params (jika ada)
        if (route.params?.productId) {
          const productFromParam = productsData.find(
            (p) => p.id === route.params.productId,
          );
          if (productFromParam) {
            setSelectedProductId(productFromParam.id);
          }
        }
      }
    } catch (error) {
      console.error("Error loading products:", error);
      showSnackbar("Gagal memuat data produk");
    }
  };

  // === PRODUK YANG DIPILIH ===
  const selectedProduct = products.find((p) => p.id === selectedProductId);

  // === PERHITUNGAN ===
  const qty = parseInt(quantity) || 0;
  const sellingPrice = selectedProduct?.sellingPrice || 0;
  const costPerUnit = selectedProduct?.costPerUnit || 0;

  const totalRevenue = sellingPrice * qty;
  const totalCost = costPerUnit * qty;
  const totalProfit = totalRevenue - totalCost;
  const profitMargin = businessCalculations.calculateMargin(
    totalCost,
    totalRevenue,
  );

  // Format currency
  const formatCurrency = (value: number): string => {
    if (!value || isNaN(value) || !isFinite(value)) return "0";
    return Math.round(value).toLocaleString("id-ID");
  };

  // === FUNGSI UTAMA ===
  const handleSaveSale = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Validasi
    if (!selectedProductId) {
      showSnackbar("Pilih produk terlebih dahulu!");
      return;
    }

    if (qty <= 0) {
      showSnackbar("Jumlah harus lebih dari 0");
      return;
    }

    if (qty > 1000) {
      showSnackbar("Maksimal 1000 unit per transaksi");
      return;
    }

    setLoading(true);

    try {
      const sale: SaleRecord = {
        id: generateId(),
        productId: selectedProductId,
        quantity: qty,
        date: date,
        notes: notes.trim() || undefined,
      };

      await storage.recordSale(sale);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSnackbar(
        `✅ Penjualan berhasil direkam! (+Rp ${formatCurrency(totalRevenue)})`,
      );

      // Reset form setelah sukses (opsional)
      setTimeout(() => {
        if (products.length > 0) {
          // Reset quantity saja, produk tetap sama
          setQuantity("1");
          setNotes("");
          setCustomerName("");
          setDate(new Date());
        }
        setLoading(false);

        // Auto navigate back after delay (opsional)
        // navigation.goBack();
      }, 1500);
    } catch (error) {
      console.error("Error saving sale:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showSnackbar("Gagal menyimpan penjualan");
      setLoading(false);
    }
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  // === HANDLER QUANTITY ===
  const handleQuantityChange = (text: string) => {
    const clean = text.replace(/[^0-9]/g, "");
    if (clean === "") {
      setQuantity("");
      return;
    }

    const num = parseInt(clean);
    if (num > 9999) {
      setQuantity("9999");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    setQuantity(clean);
  };

  const adjustQuantity = (change: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const current = parseInt(quantity) || 0;
    const newValue = Math.max(1, current + change);

    if (newValue > 9999) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showSnackbar("Maksimal 9999 unit");
      return;
    }

    setQuantity(newValue.toString());
  };

  // === RENDER PRODUCT SELECTOR MODAL ===
  const renderProductModal = () => (
    <Portal>
      <Modal
        visible={showProductModal}
        onDismiss={() => setShowProductModal(false)}
        contentContainerStyle={[
          tw`bg-white mx-5 p-6 rounded-3xl`,
          shadowStyles.hard,
          { maxHeight: "80%" },
        ]}
      >
        <Text style={tw`text-xl font-bold text-gray-800 mb-4`}>
          Pilih Produk
        </Text>

        <ScrollView style={tw`max-h-96`} showsVerticalScrollIndicator={false}>
          {products.map((product) => (
            <TouchableOpacity
              key={product.id}
              onPress={() => {
                setSelectedProductId(product.id);
                setShowProductModal(false);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[
                tw`p-4 rounded-2xl mb-3 flex-row items-center`,
                shadowStyles.soft,
                selectedProductId === product.id
                  ? tw`bg-primary-50 border border-primary-200`
                  : tw`bg-white border border-gray-200`,
              ]}
            >
              <View
                style={tw`w-12 h-12 rounded-xl bg-primary-50 items-center justify-center mr-4`}
              >
                <Icon
                  name={
                    product.category === "food"
                      ? "food"
                      : product.category === "drink"
                        ? "cup-water"
                        : product.category === "dessert"
                          ? "cupcake"
                          : product.category === "snack"
                            ? "popcorn"
                            : product.category === "bread"
                              ? "bread-slice"
                              : product.category === "coffee"
                                ? "coffee"
                                : "tag-heart"
                  }
                  size={24}
                  color={
                    selectedProductId === product.id
                      ? tw.color("primary-500")!
                      : tw.color("gray-500")!
                  }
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
                  <Text style={tw`text-sm text-gray-600 mr-3`}>
                    Rp {formatCurrency(product.sellingPrice)}
                  </Text>
                  <View
                    style={[
                      tw`px-2 py-1 rounded-full`,
                      product.margin >= 40
                        ? tw`bg-success-100`
                        : product.margin >= 25
                          ? tw`bg-warning-100`
                          : tw`bg-primary-100`,
                    ]}
                  >
                    <Text
                      style={[
                        tw`text-xs font-semibold`,
                        product.margin >= 40
                          ? tw`text-success-700`
                          : product.margin >= 25
                            ? tw`text-warning-700`
                            : tw`text-primary-700`,
                      ]}
                    >
                      {product.margin.toFixed(0)}%
                    </Text>
                  </View>
                </View>
              </View>

              {selectedProductId === product.id && (
                <Icon
                  name="check-circle"
                  size={24}
                  color={tw.color("primary-500")!}
                />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity
          onPress={() => setShowProductModal(false)}
          style={[
            tw`mt-4 h-12 rounded-xl items-center justify-center`,
            shadowStyles.soft,
            tw`bg-white border border-gray-200`,
          ]}
        >
          <Text style={tw`text-gray-800 font-semibold`}>Tutup</Text>
        </TouchableOpacity>
      </Modal>
    </Portal>
  );

  // === RENDER QUICK QUANTITY BUTTONS ===
  const renderQuickQuantity = () => (
    <View style={tw`mb-6`}>
      <Text style={tw`text-gray-700 font-semibold mb-3`}>Jumlah Cepat:</Text>
      <View style={tw`flex-row flex-wrap gap-3`}>
        {[1, 3, 5, 10, 20, 50].map((num) => (
          <TouchableOpacity
            key={num}
            onPress={() => {
              setQuantity(num.toString());
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={[
              tw`px-4 py-3 rounded-xl items-center`,
              shadowStyles.soft,
              parseInt(quantity) === num
                ? tw`bg-primary-500`
                : tw`bg-white border border-gray-200`,
            ]}
          >
            <Text
              style={[
                tw`font-semibold`,
                parseInt(quantity) === num ? tw`text-white` : tw`text-gray-700`,
              ]}
            >
              {num}
            </Text>
            <Text
              style={[
                tw`text-xs mt-1`,
                parseInt(quantity) === num
                  ? tw`text-white/80`
                  : tw`text-gray-500`,
              ]}
            >
              unit
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // === RENDER EMPTY STATE ===
  const renderEmptyState = () => (
    <Animated.View
      style={[
        tw`flex-1 justify-center items-center px-10`,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View
        style={[
          tw`w-32 h-32 rounded-3xl items-center justify-center mb-6`,
          shadowStyles.medium,
          tw`bg-primary-50`,
        ]}
      >
        <Icon name="cart-off" size={60} color={tw.color("primary-500")!} />
      </View>
      <Text style={tw`text-2xl font-bold text-gray-800 mb-3 text-center`}>
        Belum Ada Produk! 🛒
      </Text>
      <Text style={tw`text-center text-gray-600 text-sm mb-8 px-6 leading-6`}>
        Anda perlu menambahkan produk terlebih dahulu sebelum bisa merekam
        penjualan.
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
        <Text style={tw`text-white font-bold ml-2`}>Tambah Produk Pertama</Text>
      </TouchableOpacity>
      <TouchableOpacity style={tw`mt-6`} onPress={() => navigation.goBack()}>
        <Text style={tw`text-primary-500 font-semibold text-sm`}>
          Kembali ke Dashboard
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );

  // === RENDER MAIN FORM ===
  const renderForm = () => (
    <Animated.View
      style={[
        tw`flex-1`,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={tw`pb-32`}
      >
        {/* Product Selection */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-3`}>Pilih Produk</Text>

          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowProductModal(true);
            }}
            style={[
              tw`h-16 rounded-2xl px-4 flex-row items-center justify-between`,
              shadowStyles.soft,
              tw`bg-white border border-gray-200`,
            ]}
          >
            {selectedProduct ? (
              <View style={tw`flex-row items-center flex-1`}>
                <View
                  style={tw`w-10 h-10 rounded-xl bg-primary-50 items-center justify-center mr-3`}
                >
                  <Icon
                    name={
                      selectedProduct.category === "food"
                        ? "food"
                        : selectedProduct.category === "drink"
                          ? "cup-water"
                          : selectedProduct.category === "dessert"
                            ? "cupcake"
                            : selectedProduct.category === "snack"
                              ? "popcorn"
                              : selectedProduct.category === "bread"
                                ? "bread-slice"
                                : selectedProduct.category === "coffee"
                                  ? "coffee"
                                  : "tag-heart"
                    }
                    size={20}
                    color={tw.color("primary-500")!}
                  />
                </View>
                <View style={tw`flex-1`}>
                  <Text
                    style={tw`font-semibold text-gray-800`}
                    numberOfLines={1}
                  >
                    {selectedProduct.name}
                  </Text>
                  <Text style={tw`text-sm text-gray-600`}>
                    Rp {formatCurrency(selectedProduct.sellingPrice)} •{" "}
                    {selectedProduct.margin.toFixed(1)}% margin
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={tw`text-gray-400`}>Pilih produk...</Text>
            )}
            <Icon name="chevron-down" size={24} color={tw.color("gray-500")!} />
          </TouchableOpacity>

          {/* Product Summary Card */}
          {selectedProduct && (
            <View
              style={[
                tw`mt-4 rounded-xl p-4`,
                shadowStyles.soft,
                tw`bg-blue-50 border border-blue-100`,
              ]}
            >
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-sm text-gray-700`}>Modal per unit:</Text>
                <Text style={tw`text-sm font-semibold text-gray-800`}>
                  Rp {formatCurrency(selectedProduct.costPerUnit)}
                </Text>
              </View>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-sm text-gray-700`}>Harga jual:</Text>
                <Text style={tw`text-sm font-semibold text-primary-500`}>
                  Rp {formatCurrency(selectedProduct.sellingPrice)}
                </Text>
              </View>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-sm text-gray-700`}>Profit per unit:</Text>
                <Text style={tw`text-sm font-semibold text-success-500`}>
                  Rp{" "}
                  {formatCurrency(
                    selectedProduct.sellingPrice - selectedProduct.costPerUnit,
                  )}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Quantity Input */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-3`}>
            Jumlah Unit Terjual
          </Text>

          <View style={tw`flex-row items-center mb-4`}>
            {/* Minus Button */}
            <TouchableOpacity
              onPress={() => adjustQuantity(-1)}
              disabled={qty <= 1}
              style={[
                tw`w-14 h-14 rounded-xl items-center justify-center`,
                shadowStyles.soft,
                qty <= 1
                  ? tw`bg-gray-100 border border-gray-300`
                  : tw`bg-white border border-gray-200`,
              ]}
            >
              <Icon
                name="minus"
                size={24}
                color={
                  qty <= 1 ? tw.color("gray-400")! : tw.color("primary-500")!
                }
              />
            </TouchableOpacity>

            {/* Quantity Display */}
            <View
              style={[
                tw`flex-1 mx-4 h-14 rounded-xl items-center justify-center`,
                shadowStyles.soft,
                tw`bg-white border border-primary-200`,
              ]}
            >
              <Text style={tw`text-2xl font-bold text-primary-600`}>{qty}</Text>
              <Text style={tw`text-xs text-gray-500 mt-1`}>unit</Text>
            </View>

            {/* Plus Button */}
            <TouchableOpacity
              onPress={() => adjustQuantity(1)}
              disabled={qty >= 9999}
              style={[
                tw`w-14 h-14 rounded-xl items-center justify-center`,
                shadowStyles.soft,
                qty >= 9999
                  ? tw`bg-gray-100 border border-gray-300`
                  : tw`bg-white border border-gray-200`,
              ]}
            >
              <Icon
                name="plus"
                size={24}
                color={
                  qty >= 9999 ? tw.color("gray-400")! : tw.color("primary-500")!
                }
              />
            </TouchableOpacity>
          </View>

          {/* Manual Input */}
          <View
            style={[
              tw`h-14 rounded-xl px-4 flex-row items-center`,
              shadowStyles.soft,
              tw`bg-white border border-gray-200`,
            ]}
          >
            <Icon
              name="calculator"
              size={20}
              color={tw.color("gray-500")!}
              style={tw`mr-3`}
            />
            <Text style={tw`text-gray-500 mr-2`}>Input manual:</Text>
            <View style={tw`flex-1`}>
              <TextInput
                value={quantity}
                onChangeText={handleQuantityChange}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={tw.color("gray-400")!}
                style={tw`text-gray-800 text-lg text-right`}
                maxLength={4}
              />
            </View>
            <Text style={tw`text-gray-500`}>unit</Text>
          </View>

          {/* Quick Quantity Buttons */}
          {renderQuickQuantity()}
        </View>

        {/* Customer & Notes (Optional) */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-3`}>
            Informasi Tambahan (Opsional)
          </Text>

          {/* Customer Name */}
          <View style={tw`mb-4`}>
            <Text style={tw`text-gray-600 text-sm mb-2`}>Nama Pelanggan</Text>
            <View
              style={[
                tw`h-14 rounded-xl px-4 flex-row items-center`,
                shadowStyles.soft,
                tw`bg-white border border-gray-200`,
              ]}
            >
              <Icon
                name="account-outline"
                size={20}
                color={tw.color("gray-500")!}
                style={tw`mr-3`}
              />
              <TextInput
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Contoh: Toko Sejahtera"
                placeholderTextColor={tw.color("gray-400")!}
                style={tw`flex-1 text-gray-800`}
                maxLength={100}
              />
            </View>
          </View>

          {/* Notes */}
          <View>
            <Text style={tw`text-gray-600 text-sm mb-2`}>Catatan</Text>
            <View
              style={[
                tw`rounded-xl px-4 py-3 min-h-24`,
                shadowStyles.soft,
                tw`bg-white border border-gray-200`,
              ]}
            >
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Contoh: Pembayaran via transfer, pesanan khusus, dll."
                placeholderTextColor={tw.color("gray-400")!}
                style={tw`text-gray-800 text-base`}
                multiline
                textAlignVertical="top"
                maxLength={500}
              />
            </View>
            <Text style={tw`text-xs text-gray-500 mt-2 text-right`}>
              {notes.length}/500 karakter
            </Text>
          </View>
        </View>

        {/* Transaction Summary */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-4`}>
            Ringkasan Transaksi
          </Text>

          <View
            style={[
              tw`rounded-2xl p-5`,
              shadowStyles.medium,
              tw`bg-white border border-gray-200`,
            ]}
          >
            {/* Header */}
            <View style={tw`flex-row justify-between items-center mb-4`}>
              <Text style={tw`text-lg font-bold text-gray-800`}>
                Total Transaksi
              </Text>
              <View
                style={[
                  tw`px-3 py-1.5 rounded-full`,
                  totalProfit >= 0 ? tw`bg-success-100` : tw`bg-danger-100`,
                ]}
              >
                <Text
                  style={[
                    tw`text-sm font-semibold`,
                    totalProfit >= 0
                      ? tw`text-success-700`
                      : tw`text-danger-700`,
                  ]}
                >
                  {totalProfit >= 0 ? "UNTUNG" : "RUGI"}
                </Text>
              </View>
            </View>

            {/* Detail */}
            <View style={tw`gap-3`}>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Harga per unit:</Text>
                <Text style={tw`text-gray-800`}>
                  Rp {formatCurrency(sellingPrice)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Jumlah unit:</Text>
                <Text style={tw`text-gray-800`}>{qty} unit</Text>
              </View>

              <View style={tw`h-px bg-gray-300 my-2`} />

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700 font-semibold`}>
                  Total Pendapatan:
                </Text>
                <Text style={tw`font-bold text-primary-500 text-lg`}>
                  Rp {formatCurrency(totalRevenue)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Total Modal:</Text>
                <Text style={tw`text-gray-800`}>
                  Rp {formatCurrency(totalCost)}
                </Text>
              </View>

              <View style={tw`h-px bg-gray-300 my-2`} />

              <View style={tw`flex-row justify-between items-center`}>
                <Text style={tw`text-gray-700 font-semibold`}>
                  Keuntungan Bersih:
                </Text>
                <View style={tw`items-end`}>
                  <Text
                    style={[
                      tw`font-bold text-xl`,
                      totalProfit >= 0
                        ? tw`text-success-500`
                        : tw`text-danger-500`,
                    ]}
                  >
                    Rp {formatCurrency(totalProfit)}
                  </Text>
                  <Text
                    style={[
                      tw`text-sm`,
                      totalProfit >= 0
                        ? tw`text-success-600`
                        : tw`text-danger-600`,
                    ]}
                  >
                    ({profitMargin.toFixed(1)}% margin)
                  </Text>
                </View>
              </View>
            </View>

            {/* Tips */}
            <View
              style={tw`mt-6 bg-blue-50 rounded-xl p-4 border border-blue-100`}
            >
              <Text style={tw`text-blue-800 font-semibold mb-2`}>
                💡 Tips Penjualan:
              </Text>
              <Text style={tw`text-gray-700 text-sm`}>
                • Rekam setiap transaksi untuk analisis akurat{"\n"}• Catat nama
                pelanggan untuk pelacakan{"\n"}• Pantau margin untuk optimasi
                harga
              </Text>
            </View>
          </View>
        </View>

        {/* Recent Sales Preview */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-3`}>
            Penjualan Terakhir Produk Ini
          </Text>

          <View
            style={[
              tw`rounded-xl p-4`,
              shadowStyles.soft,
              tw`bg-gray-50 border border-gray-200`,
            ]}
          >
            <Text style={tw`text-gray-600 text-sm text-center`}>
              Fitur ini membutuhkan implementasi getSalesByProductId
            </Text>
          </View>
        </View>
      </ScrollView>
    </Animated.View>
  );

  return (
    <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={tw`flex-1`}
      >
        {/* Header */}
        <LinearGradient
          colors={[tw.color("primary-400")!, tw.color("primary-600")!]}
          style={tw`px-5 pt-14 pb-6 rounded-b-3xl`}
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
                Rekam Penjualan
              </Text>
              <Text style={tw`text-primary-100 text-sm`}>
                Catat setiap transaksi dengan mudah
              </Text>
            </View>

            <TouchableOpacity
              onPress={loadProducts}
              style={tw`w-10 h-10 rounded-full bg-white/20 items-center justify-center`}
            >
              <Icon name="refresh" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {/* Stats Bar */}
          <View style={tw`flex-row justify-between items-center`}>
            <View style={tw`items-center`}>
              <Text style={tw`text-white text-sm opacity-90`}>Produk</Text>
              <Text style={tw`text-white text-lg font-bold`}>
                {products.length}
              </Text>
            </View>

            <View style={tw`w-px h-6 bg-white/30`} />

            <View style={tw`items-center`}>
              <Text style={tw`text-white text-sm opacity-90`}>Hari Ini</Text>
              <Text style={tw`text-white text-lg font-bold`}>
                {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                })}
              </Text>
            </View>

            <View style={tw`w-px h-6 bg-white/30`} />

            <View style={tw`items-center`}>
              <Text style={tw`text-white text-sm opacity-90`}>Target</Text>
              <Text style={tw`text-white text-lg font-bold`}>+{qty}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Content */}
        <View style={tw`flex-1 px-5 pt-5`}>
          {products.length === 0 ? renderEmptyState() : renderForm()}
        </View>

        {/* Fixed Bottom Navigation */}
        {products.length > 0 && (
          <View
            style={tw`absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-5 py-5`}
          >
            <View style={tw`flex-row gap-3`}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={[
                  tw`flex-1 h-12 rounded-xl items-center justify-center`,
                  shadowStyles.soft,
                  tw`bg-white border border-gray-200`,
                ]}
              >
                <Text style={tw`text-gray-800 font-semibold`}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSaveSale}
                disabled={loading || !selectedProductId || qty <= 0}
                style={[
                  tw`flex-1 h-12 rounded-xl items-center justify-center`,
                  shadowStyles.medium,
                  loading || !selectedProductId || qty <= 0
                    ? tw`bg-primary-300`
                    : tw`bg-primary-500`,
                ]}
              >
                {loading ? (
                  <View style={tw`flex-row items-center`}>
                    <Icon
                      name="loading"
                      size={20}
                      color="white"
                      style={tw`mr-2`}
                    />
                    <Text style={tw`text-white font-semibold`}>
                      Menyimpan...
                    </Text>
                  </View>
                ) : (
                  <View style={tw`flex-row items-center`}>
                    <Text style={tw`text-white font-semibold mr-2`}>
                      Simpan Penjualan
                    </Text>
                    <Icon name="check-circle" size={20} color="white" />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {!selectedProductId && (
              <Text style={tw`text-red-500 text-xs text-center mt-2`}>
                ⚠️ Pilih produk terlebih dahulu
              </Text>
            )}

            {qty <= 0 && selectedProductId && (
              <Text style={tw`text-red-500 text-xs text-center mt-2`}>
                ⚠️ Jumlah harus lebih dari 0
              </Text>
            )}
          </View>
        )}

        {/* Modals */}
        {renderProductModal()}

        {/* Snackbar */}
        <Snackbar
          visible={snackbarVisible}
          onDismiss={() => setSnackbarVisible(false)}
          duration={2000}
          style={[tw`bg-gray-800 rounded-xl mx-5 mb-20`, shadowStyles.medium]}
        >
          <Text style={tw`text-white`}>{snackbarMessage}</Text>
        </Snackbar>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
