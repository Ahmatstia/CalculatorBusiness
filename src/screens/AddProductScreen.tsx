import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
  TextInput as RNTextInput,
  SafeAreaView,
  Animated as RNAnimated,
} from "react-native";
import { Snackbar, Modal, Portal } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Slider } from "@miblanchard/react-native-slider";
import Animated from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product } from "../types";

const { width } = Dimensions.get("window");

// Fungsi simple untuk generate ID
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

interface CostItem {
  id: string;
  name: string;
  unitCost: number;
  quantity: number;
  totalCost: number;
}

export default function AddProductScreen({ navigation }: any) {
  // === STATE UTAMA ===
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [product, setProduct] = useState<Partial<Product>>({
    id: generateId(),
    name: "",
    category: "food",
    costPerUnit: 0,
    sellingPrice: 0,
    margin: 0,
    targetSales: 50,
    createdAt: new Date(),
    notes: "",
  });

  const [customCategory, setCustomCategory] = useState("");
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  // === STATE PRODUKSI ===
  const [productionUnitCount, setProductionUnitCount] = useState<number>(10);
  const [costItems, setCostItems] = useState<CostItem[]>([
    {
      id: generateId(),
      name: "Bahan Baku Utama",
      unitCost: 0,
      quantity: 1,
      totalCost: 0,
    },
  ]);

  const [calculationType, setCalculationType] = useState<"markup" | "margin">(
    "markup",
  );
  const [targetPercent, setTargetPercent] = useState<string>("50");
  const [useManualPrice, setUseManualPrice] = useState(false);
  const [manualPrice, setManualPrice] = useState("");

  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  // Animasi fade sederhana
  const fadeAnim = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    // Fade in effect
    RNAnimated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [step]);

  // === CALCULATED VALUES ===
  const totalProductionCost = costItems.reduce(
    (sum, item) => sum + item.totalCost,
    0,
  );

  const costPerUnit =
    productionUnitCount > 0
      ? totalProductionCost / productionUnitCount
      : totalProductionCost;

  const sellingPrice = product.sellingPrice || 0;
  const profitPerUnit = sellingPrice - costPerUnit;
  const totalProfit = profitPerUnit * productionUnitCount;
  const currentMargin = product.margin || 0;

  // === EFFECTS ===
  useEffect(() => {
    setProduct((prev) => ({
      ...prev,
      costPerUnit: costPerUnit,
    }));
  }, [costPerUnit]);

  useEffect(() => {
    const cost = costPerUnit;

    if (cost <= 0 || useManualPrice) return;

    let calculatedPrice = 0;
    const percent = parseFloat(targetPercent) || 50;

    if (calculationType === "markup") {
      calculatedPrice = businessCalculations.calculateSellingPriceFromMarkup(
        cost,
        percent,
      );
    } else {
      if (percent >= 100) {
        showSnackbar("Margin tidak boleh 100% atau lebih");
        setTargetPercent("99");
        return;
      }
      calculatedPrice = businessCalculations.calculateSellingPriceFromMargin(
        cost,
        percent,
      );
    }

    if (
      !calculatedPrice ||
      calculatedPrice <= 0 ||
      !isFinite(calculatedPrice)
    ) {
      showSnackbar("Harga tidak valid dengan persentase ini");
      return;
    }

    const roundedPrice = Math.round(calculatedPrice / 100) * 100;
    const newMargin = businessCalculations.calculateMargin(cost, roundedPrice);

    setProduct((prev) => ({
      ...prev,
      sellingPrice: roundedPrice,
      margin: newMargin,
    }));
  }, [costPerUnit, targetPercent, calculationType, useManualPrice]);

  useEffect(() => {
    if (!useManualPrice || !manualPrice) return;

    const cost = costPerUnit;
    const price = parseInt(manualPrice.replace(/\./g, "")) || 0;

    if (price > 0) {
      const newMargin = businessCalculations.calculateMargin(cost, price);

      let calculatedPercent = 0;
      if (calculationType === "markup") {
        calculatedPercent = businessCalculations.calculateMarkup(cost, price);
      } else {
        calculatedPercent = newMargin;
      }

      setProduct((prev) => ({
        ...prev,
        sellingPrice: price,
        margin: newMargin,
      }));

      setTargetPercent(calculatedPercent.toFixed(0));
    }
  }, [manualPrice, useManualPrice, costPerUnit]);

  // === FUNCTIONS ===
  const formatCurrency = (value: number) => {
    if (!value || isNaN(value) || !isFinite(value)) return "0";
    return Math.round(value).toLocaleString("id-ID");
  };

  const formatCompactCurrency = (value: number) => {
    if (value >= 1000000) return `Rp ${(value / 1000000).toFixed(1)}jt`;
    if (value >= 1000) return `Rp ${Math.round(value / 1000)}rb`;
    return `Rp ${Math.round(value)}`;
  };

  const formatInputCurrency = (text: string): string => {
    const numeric = text.replace(/[^0-9]/g, "");
    if (!numeric) return "";
    return parseInt(numeric).toLocaleString("id-ID");
  };

  const parseCurrency = (text: string): number => {
    if (!text) return 0;
    const clean = text.replace(/\./g, "");
    return parseFloat(clean) || 0;
  };

  const updateCostItem = (id: string, updates: Partial<CostItem>) => {
    setCostItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const updated = { ...item, ...updates };
          if (
            updates.unitCost !== undefined ||
            updates.quantity !== undefined
          ) {
            updated.totalCost = updated.unitCost * updated.quantity;
          }
          return updated;
        }
        return item;
      }),
    );
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (!product.name?.trim()) {
        showSnackbar("Kasih nama dulu produknya ya!");
        return;
      }
      if (product.name.trim().length < 2) {
        showSnackbar("Nama produk minimal 2 karakter");
        return;
      }
      if (!product.category) {
        showSnackbar("Pilih atau isi kategori produk");
        return;
      }
    }

    if (step === 2) {
      if (productionUnitCount <= 0) {
        showSnackbar("Isi jumlah unit yang akan dibuat");
        return;
      }

      const emptyCosts = costItems.filter(
        (item) => item.unitCost <= 0 || !item.name.trim(),
      );
      if (emptyCosts.length > 0) {
        showSnackbar("Isi semua biaya produksi terlebih dahulu");
        return;
      }

      if (totalProductionCost <= 0) {
        showSnackbar("Total biaya produksi harus lebih dari 0");
        return;
      }
    }

    if (step === 3) {
      const price = product.sellingPrice || 0;
      const cost = costPerUnit;

      if (price <= 0) {
        showSnackbar("Tentukan harga jual dulu");
        return;
      }
      if (price <= cost) {
        showSnackbar("Harga jual harus lebih besar dari modal");
        return;
      }
    }

    setStep((step + 1) as 1 | 2 | 3 | 4);
  };

  const handlePrevStep = () => {
    if (step > 1) setStep((step - 1) as 1 | 2 | 3 | 4);
  };

  const handleSaveProduct = async () => {
    if (!product.name?.trim()) {
      showSnackbar("Nama produk belum diisi");
      return;
    }

    if (!product.category) {
      showSnackbar("Kategori produk belum diisi");
      return;
    }

    const cost = costPerUnit;
    if (cost <= 0) {
      showSnackbar("Biaya produksi harus lebih dari 0");
      return;
    }

    const price = product.sellingPrice || 0;
    if (price <= 0) {
      showSnackbar("Tentukan harga jual dulu");
      return;
    }

    if (price <= cost) {
      showSnackbar("Harga jual harus lebih besar dari modal");
      return;
    }

    const margin = businessCalculations.calculateMargin(cost, price);
    if (margin < 1) {
      showSnackbar("Margin terlalu kecil (<1%), cek harga jual");
      return;
    }

    setLoading(true);

    try {
      const fullProduct: Product = {
        id: product.id || generateId(),
        name: product.name.trim(),
        category: product.category,
        costPerUnit: cost,
        sellingPrice: price,
        margin: margin,
        targetSales: product.targetSales || 50,
        createdAt: new Date(),
        notes: product.notes?.trim() || "",
      };

      await storage.saveProduct(fullProduct);

      showSnackbar(`✅ "${product.name}" berhasil disimpan!`);

      setTimeout(() => {
        resetForm();
        setLoading(false);
        navigation.goBack();
      }, 1500);
    } catch (error) {
      console.error("Error saving product:", error);
      showSnackbar("Gagal menyimpan, coba lagi");
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setProduct({
      id: generateId(),
      name: "",
      category: "food",
      costPerUnit: 0,
      sellingPrice: 0,
      margin: 0,
      targetSales: 50,
      createdAt: new Date(),
      notes: "",
    });
    setProductionUnitCount(10);
    setCostItems([
      {
        id: generateId(),
        name: "Bahan Baku Utama",
        unitCost: 0,
        quantity: 1,
        totalCost: 0,
      },
    ]);
    setCalculationType("markup");
    setTargetPercent("50");
    setUseManualPrice(false);
    setManualPrice("");
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  // === RENDER FUNCTIONS ===
  const renderStep1 = () => (
    <RNAnimated.View style={[tw`px-5`, { opacity: fadeAnim }]}>
      {/* Title */}
      <View style={tw`mb-4 pt-2`}>
        <Text style={tw`text-2xl font-bold text-gray-800 mb-1`}>
          Detail Produk
        </Text>
        <Text style={tw`text-gray-500`}>Informasi dasar produk baru</Text>
      </View>

      {/* Product Name */}
      <View style={tw`mb-6`}>
        <View style={tw`flex-row items-center mb-3`}>
          <View
            style={tw`w-8 h-8 rounded-full bg-primary-50 items-center justify-center mr-3`}
          >
            <Text style={tw`text-primary-500 font-bold text-sm`}>1</Text>
          </View>
          <Text style={tw`text-gray-700 font-semibold`}>Nama Produk</Text>
        </View>
        <View
          style={[
            tw`h-14 rounded-2xl px-4 flex-row items-center`,
            shadowStyles.soft,
            tw`bg-white border border-gray-200`,
          ]}
        >
          <Icon
            name="tag-outline"
            size={20}
            color={tw.color("gray-500")}
            style={tw`mr-3`}
          />
          <RNTextInput
            value={product.name || ""}
            onChangeText={(text) => setProduct({ ...product, name: text })}
            placeholder="Contoh: Brownies Coklat Keju"
            placeholderTextColor={tw.color("gray-400")}
            style={tw`flex-1 text-gray-800 text-base`}
            maxLength={100}
          />
        </View>
        <Text style={tw`text-xs text-gray-500 mt-2`}>
          {product.name?.length || 0}/100 karakter
        </Text>
      </View>

      {/* Category */}
      <View style={tw`mb-6`}>
        <View style={tw`flex-row items-center mb-3`}>
          <View
            style={tw`w-8 h-8 rounded-full bg-primary-50 items-center justify-center mr-3`}
          >
            <Text style={tw`text-primary-500 font-bold text-sm`}>2</Text>
          </View>
          <Text style={tw`text-gray-700 font-semibold`}>Kategori</Text>
        </View>

        <View style={tw`flex-row flex-wrap gap-2 mb-4`}>
          {[
            { value: "food", label: "Makanan", icon: "food" },
            { value: "drink", label: "Minuman", icon: "cup-water" },
            { value: "dessert", label: "Dessert", icon: "cupcake" },
            { value: "snack", label: "Snack", icon: "popcorn" },
            { value: "bread", label: "Roti & Kue", icon: "bread-slice" },
            { value: "coffee", label: "Kopi & Teh", icon: "coffee" },
          ].map((cat) => (
            <TouchableOpacity
              key={cat.value}
              onPress={() => setProduct({ ...product, category: cat.value })}
              style={[
                tw`flex-1 min-w-[30%] items-center py-3 rounded-xl`,
                shadowStyles.soft,
                product.category === cat.value
                  ? tw`bg-primary-500`
                  : tw`bg-white border border-gray-200`,
              ]}
            >
              <Icon
                name={cat.icon}
                size={20}
                color={
                  product.category === cat.value
                    ? "white"
                    : tw.color("gray-600")
                }
                style={tw`mb-2`}
              />
              <Text
                style={[
                  tw`text-xs font-semibold`,
                  product.category === cat.value
                    ? tw`text-white`
                    : tw`text-gray-600`,
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Custom Category */}
        <TouchableOpacity
          onPress={() => setShowCategoryModal(true)}
          style={[
            tw`h-12 rounded-xl flex-row items-center justify-center`,
            shadowStyles.soft,
            tw`bg-white border border-gray-200`,
          ]}
        >
          <Icon name="plus" size={20} color={tw.color("primary-500")} />
          <Text style={tw`ml-2 text-primary-500 font-semibold`}>
            Tambah Kategori Lain
          </Text>
        </TouchableOpacity>
      </View>

      {/* Notes */}
      <View style={tw`mb-6`}>
        <View style={tw`flex-row items-center mb-3`}>
          <View
            style={tw`w-8 h-8 rounded-full bg-primary-50 items-center justify-center mr-3`}
          >
            <Text style={tw`text-primary-500 font-bold text-sm`}>3</Text>
          </View>
          <Text style={tw`text-gray-700 font-semibold`}>
            Catatan (Opsional)
          </Text>
        </View>
        <View
          style={[
            tw`rounded-2xl px-4 py-3`,
            shadowStyles.soft,
            tw`bg-white border border-gray-200`,
          ]}
        >
          <RNTextInput
            value={product.notes || ""}
            onChangeText={(text) => setProduct({ ...product, notes: text })}
            placeholder="Deskripsi atau catatan khusus..."
            placeholderTextColor={tw.color("gray-400")}
            style={tw`text-gray-800 text-base min-h-24`}
            multiline
            textAlignVertical="top"
            maxLength={500}
          />
        </View>
        <Text style={tw`text-xs text-gray-500 mt-2`}>
          {product.notes?.length || 0}/500 karakter
        </Text>
      </View>
    </RNAnimated.View>
  );

  const renderStep2 = () => {
    return (
      <RNAnimated.View style={[tw`px-5`, { opacity: fadeAnim }]}>
        {/* Title */}
        <View style={tw`mb-4 pt-2`}>
          <Text style={tw`text-2xl font-bold text-gray-800 mb-1`}>
            Rencana Produksi
          </Text>
          <Text style={tw`text-gray-500`}>
            Hitung biaya untuk membuat produk
          </Text>
        </View>

        {/* Bagian 1: Jumlah Unit yang Akan Dibuat */}
        <View style={tw`mb-6`}>
          <View style={tw`flex-row items-center mb-3`}>
            <View
              style={tw`w-8 h-8 rounded-full bg-blue-50 items-center justify-center mr-3`}
            >
              <Icon
                name="package-variant"
                size={18}
                color={tw.color("blue-600")}
              />
            </View>
            <Text style={tw`text-gray-700 font-semibold`}>
              Jumlah Unit yang Akan Dibuat
            </Text>
          </View>

          <Text style={tw`text-gray-600 mb-4`}>
            Berapa unit yang akan Anda buat sekaligus?
          </Text>

          {/* Quick Unit Buttons */}
          <View style={tw`flex-row gap-2 mb-4`}>
            {[5, 10, 20, 50].map((unit) => (
              <TouchableOpacity
                key={unit}
                onPress={() => setProductionUnitCount(unit)}
                style={[
                  tw`flex-1 py-3 rounded-xl items-center`,
                  shadowStyles.soft,
                  productionUnitCount === unit
                    ? tw`bg-primary-500`
                    : tw`bg-white border border-gray-200`,
                ]}
              >
                <Text
                  style={[
                    tw`font-semibold`,
                    productionUnitCount === unit
                      ? tw`text-white`
                      : tw`text-gray-700`,
                  ]}
                >
                  {unit} unit
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Custom Unit Input */}
          <View
            style={[
              tw`h-14 rounded-xl px-4 flex-row items-center mb-4`,
              shadowStyles.soft,
              tw`bg-white border border-gray-200`,
            ]}
          >
            <Icon
              name="calculator"
              size={20}
              color={tw.color("gray-500")}
              style={tw`mr-3`}
            />
            <RNTextInput
              value={productionUnitCount.toString()}
              onChangeText={(text) => {
                const cleaned = text.replace(/[^0-9]/g, "");
                const unitCount = parseInt(cleaned) || 0;
                setProductionUnitCount(Math.min(unitCount, 9999));
              }}
              placeholder="Jumlah unit yang dibuat"
              placeholderTextColor={tw.color("gray-400")}
              keyboardType="numeric"
              style={tw`flex-1 text-gray-800 text-base`}
            />
            <Text style={tw`text-gray-500 ml-2`}>unit</Text>
          </View>

          {/* Info */}
          <View style={tw`bg-blue-50 rounded-xl p-4 border border-blue-100`}>
            <Text style={tw`text-blue-800 font-semibold mb-2`}>
              📝 Perhitungan:
            </Text>
            <Text style={tw`text-gray-700`}>
              Anda akan membuat{" "}
              <Text style={tw`font-bold`}>{productionUnitCount} unit</Text>{" "}
              sekaligus. Biaya bahan di bawah ini adalah total untuk membuat{" "}
              {productionUnitCount} unit.
            </Text>
          </View>
        </View>

        {/* Bagian 2: Biaya Produksi */}
        <View style={tw`mb-6`}>
          <View style={tw`flex-row items-center mb-3`}>
            <View
              style={tw`w-8 h-8 rounded-full bg-primary-50 items-center justify-center mr-3`}
            >
              <Icon name="cash" size={18} color={tw.color("primary-600")} />
            </View>
            <Text style={tw`text-gray-700 font-semibold`}>
              Biaya Bahan Baku
            </Text>
          </View>

          <Text style={tw`text-gray-600 mb-4`}>
            Masukkan semua bahan yang dibutuhkan untuk membuat{" "}
            {productionUnitCount} unit:
          </Text>

          {/* Cost Items */}
          <View style={tw`gap-3 mb-4`}>
            {costItems.map((item, index) => (
              <View
                key={item.id}
                style={[
                  tw`rounded-xl p-4`,
                  shadowStyles.soft,
                  tw`bg-white border border-gray-200`,
                ]}
              >
                {/* Item Header */}
                <View style={tw`flex-row justify-between items-center mb-3`}>
                  <Text style={tw`text-gray-800 font-semibold`}>
                    Item {index + 1}: {item.name || "Belum diisi"}
                  </Text>
                  {costItems.length > 1 && (
                    <TouchableOpacity
                      onPress={() =>
                        setCostItems((prev) =>
                          prev.filter((i) => i.id !== item.id),
                        )
                      }
                      style={tw`w-8 h-8 rounded-full bg-red-50 items-center justify-center`}
                    >
                      <Icon
                        name="trash-can-outline"
                        size={16}
                        color={tw.color("red-500")}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Input Fields */}
                <View style={tw`gap-3`}>
                  {/* Nama Item */}
                  <View>
                    <Text style={tw`text-gray-600 text-sm mb-1`}>
                      Nama Bahan
                    </Text>
                    <RNTextInput
                      value={item.name}
                      onChangeText={(text) =>
                        updateCostItem(item.id, { name: text })
                      }
                      placeholder="Contoh: Tepung Terigu"
                      placeholderTextColor={tw.color("gray-400")}
                      style={tw`h-12 border border-gray-300 rounded-lg px-4 text-gray-800`}
                    />
                  </View>

                  <View style={tw`flex-row gap-3`}>
                    {/* Biaya per Item */}
                    <View style={tw`flex-1`}>
                      <Text style={tw`text-gray-600 text-sm mb-1`}>
                        Harga Bahan
                      </Text>
                      <View
                        style={tw`h-12 border border-gray-300 rounded-lg px-4 flex-row items-center`}
                      >
                        <Text style={tw`text-gray-500 mr-1`}>Rp</Text>
                        <RNTextInput
                          value={
                            item.unitCost === 0
                              ? ""
                              : formatCurrency(item.unitCost)
                          }
                          onChangeText={(text) => {
                            const cleaned = text.replace(/[^0-9]/g, "");
                            updateCostItem(item.id, {
                              unitCost: parseFloat(cleaned) || 0,
                            });
                          }}
                          placeholder="0"
                          placeholderTextColor={tw.color("gray-400")}
                          keyboardType="numeric"
                          style={tw`flex-1 text-gray-800 text-right`}
                        />
                      </View>
                    </View>

                    {/* Quantity */}
                    <View style={tw`flex-1`}>
                      <Text style={tw`text-gray-600 text-sm mb-1`}>Jumlah</Text>
                      <View
                        style={tw`h-12 border border-gray-300 rounded-lg px-4 flex-row items-center`}
                      >
                        <RNTextInput
                          value={item.quantity.toString()}
                          onChangeText={(text) => {
                            const cleaned = text.replace(/[^0-9]/g, "");
                            updateCostItem(item.id, {
                              quantity: parseFloat(cleaned) || 1,
                            });
                          }}
                          placeholder="1"
                          placeholderTextColor={tw.color("gray-400")}
                          keyboardType="numeric"
                          style={tw`flex-1 text-gray-800 text-center`}
                        />
                        <Text style={tw`text-gray-500 ml-1`}>pcs</Text>
                      </View>
                    </View>
                  </View>

                  {/* Total Cost untuk Item Ini */}
                  <View
                    style={tw`bg-gray-100 rounded-lg p-3 border border-gray-200`}
                  >
                    <View style={tw`flex-row justify-between`}>
                      <Text style={tw`text-gray-700`}>
                        Total untuk item ini:
                      </Text>
                      <Text style={tw`font-bold text-gray-800`}>
                        Rp {formatCurrency(item.totalCost)}
                      </Text>
                    </View>
                    <Text style={tw`text-xs text-gray-500 mt-1`}>
                      Rp {formatCurrency(item.unitCost)} × {item.quantity} pcs
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Add More Cost Item */}
          <TouchableOpacity
            onPress={() =>
              setCostItems((prev) => [
                ...prev,
                {
                  id: generateId(),
                  name: "",
                  unitCost: 0,
                  quantity: 1,
                  totalCost: 0,
                },
              ])
            }
            style={[
              tw`py-3 px-4 rounded-xl flex-row items-center justify-center mb-6`,
              shadowStyles.soft,
              tw`bg-white border border-gray-300`,
            ]}
            activeOpacity={0.7}
          >
            <Icon
              name="plus-circle-outline"
              size={20}
              color={tw.color("primary-500")}
            />
            <Text style={tw`ml-2 text-primary-500 font-semibold`}>
              Tambah Bahan Lain
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bagian 3: Ringkasan Perhitungan */}
        <View style={tw`mb-6`}>
          <View style={tw`flex-row items-center mb-3`}>
            <View
              style={tw`w-8 h-8 rounded-full bg-green-50 items-center justify-center mr-3`}
            >
              <Icon name="calculator" size={18} color={tw.color("green-600")} />
            </View>
            <Text style={tw`text-gray-700 font-semibold`}>
              Ringkasan Biaya Produksi
            </Text>
          </View>

          <View
            style={[
              tw`rounded-xl p-5`,
              shadowStyles.medium,
              tw`bg-white border border-gray-200`,
            ]}
          >
            {/* Total Biaya untuk Semua Unit */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-gray-600 mb-3`}>
                Total Biaya untuk {productionUnitCount} unit:
              </Text>
              <View style={tw`gap-2`}>
                {costItems.map((item, index) => (
                  <View key={item.id} style={tw`flex-row justify-between`}>
                    <Text style={tw`text-gray-700`}>
                      {index + 1}. {item.name || "Belum diisi"}
                    </Text>
                    <Text style={tw`text-gray-800`}>
                      Rp {formatCurrency(item.totalCost)}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={tw`h-px bg-gray-300 my-3`} />
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`font-bold text-gray-800`}>Total Biaya:</Text>
                <Text style={tw`font-bold text-primary-600 text-lg`}>
                  Rp {formatCurrency(totalProductionCost)}
                </Text>
              </View>
            </View>

            {/* Biaya per Unit */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-gray-600 mb-2`}>Biaya per Unit:</Text>
              <View
                style={tw`bg-blue-50 rounded-lg p-4 border border-blue-100`}
              >
                <View style={tw`flex-row justify-between mb-2`}>
                  <Text style={tw`text-gray-700`}>Total biaya:</Text>
                  <Text style={tw`text-gray-800`}>
                    Rp {formatCurrency(totalProductionCost)}
                  </Text>
                </View>
                <View style={tw`flex-row justify-between mb-2`}>
                  <Text style={tw`text-gray-700`}>÷ Jumlah unit:</Text>
                  <Text style={tw`text-gray-800`}>
                    {productionUnitCount} unit
                  </Text>
                </View>
                <View style={tw`h-px bg-gray-300 my-2`} />
                <View style={tw`flex-row justify-between`}>
                  <Text style={tw`font-bold text-blue-700`}>
                    Biaya per Unit:
                  </Text>
                  <Text style={tw`font-bold text-blue-600 text-xl`}>
                    Rp {formatCurrency(costPerUnit)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Total Modal yang Dibutuhkan */}
            <View style={tw`mb-4`}>
              <Text style={tw`text-gray-600 mb-2`}>Modal yang Dibutuhkan:</Text>
              <View
                style={tw`bg-yellow-50 rounded-lg p-4 border border-yellow-100`}
              >
                <Text style={tw`text-yellow-800 font-semibold mb-2`}>
                  Untuk membuat {productionUnitCount} unit:
                </Text>
                <Text style={tw`text-gray-700 text-lg`}>
                  Rp {formatCurrency(totalProductionCost)}
                </Text>
              </View>
            </View>

            {/* Tips */}
            <View
              style={tw`mt-4 bg-yellow-50 rounded-lg p-3 border border-yellow-100`}
            >
              <Text style={tw`text-yellow-800 font-semibold mb-1`}>
                💡 Tips:
              </Text>
              <Text style={tw`text-gray-700 text-sm`}>
                • Pastikan semua biaya sudah termasuk (bahan, packaging, tenaga
                kerja) • Jangan lupa biaya tak terduga (±10% dari total biaya) •
                Simpan perhitungan ini untuk referensi
              </Text>
            </View>
          </View>
        </View>

        {/* Next Step Info */}
        <View
          style={tw`bg-primary-50 rounded-xl p-4 border border-primary-100`}
        >
          <Text style={tw`text-primary-800 font-semibold mb-1`}>
            Selanjutnya: Menentukan Harga Jual
          </Text>
          <Text style={tw`text-gray-700 text-sm`}>
            Berdasarkan biaya Rp {formatCurrency(costPerUnit)} per unit, kita
            akan menentukan harga jual yang optimal.
          </Text>
        </View>
      </RNAnimated.View>
    );
  };

  const renderStep3 = () => {
    return (
      <RNAnimated.View style={[tw`px-5`, { opacity: fadeAnim }]}>
        {/* Biaya Produksi Summary */}
        <View style={tw`mb-6 mt-4`}>
          <Text style={tw`text-gray-600 mb-2`}>Biaya Produksi Anda:</Text>
          <Text style={tw`text-2xl font-bold text-gray-800`}>
            Rp {formatCurrency(costPerUnit)} per unit
          </Text>
          <Text style={tw`text-gray-500 text-sm mt-1`}>
            Total untuk {productionUnitCount} unit: Rp{" "}
            {formatCurrency(totalProductionCost)}
          </Text>
          <View style={tw`h-1 bg-gray-300 rounded-full mt-3`} />
        </View>

        {/* Cara Hitung Untung */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-4`}>
            Cara Hitung Untung
          </Text>

          <View style={tw`flex-row gap-3 mb-6`}>
            <TouchableOpacity
              onPress={() => {
                setCalculationType("markup");
                setUseManualPrice(false);
              }}
              style={[
                tw`flex-1 items-center py-4 rounded-2xl`,
                shadowStyles.soft,
                calculationType === "markup" && !useManualPrice
                  ? tw`bg-primary-500`
                  : tw`bg-white border border-gray-200`,
              ]}
            >
              <Icon
                name="cash"
                size={24}
                color={
                  calculationType === "markup" && !useManualPrice
                    ? "white"
                    : tw.color("gray-600")
                }
              />
              <Text
                style={[
                  tw`mt-2 font-semibold`,
                  calculationType === "markup" && !useManualPrice
                    ? tw`text-white`
                    : tw`text-gray-700`,
                ]}
              >
                Dari Modal
              </Text>
              <Text
                style={[
                  tw`text-xs mt-1`,
                  calculationType === "markup" && !useManualPrice
                    ? tw`text-white/80`
                    : tw`text-gray-500`,
                ]}
              >
                Untung X% dari modal
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setCalculationType("margin");
                setUseManualPrice(false);
              }}
              style={[
                tw`flex-1 items-center py-4 rounded-2xl`,
                shadowStyles.soft,
                calculationType === "margin" && !useManualPrice
                  ? tw`bg-primary-500`
                  : tw`bg-white border border-gray-200`,
              ]}
            >
              <Icon
                name="tag"
                size={24}
                color={
                  calculationType === "margin" && !useManualPrice
                    ? "white"
                    : tw.color("gray-600")
                }
              />
              <Text
                style={[
                  tw`mt-2 font-semibold`,
                  calculationType === "margin" && !useManualPrice
                    ? tw`text-white`
                    : tw`text-gray-700`,
                ]}
              >
                Dari Harga
              </Text>
              <Text
                style={[
                  tw`text-xs mt-1`,
                  calculationType === "margin" && !useManualPrice
                    ? tw`text-white/80`
                    : tw`text-gray-500`,
                ]}
              >
                Untung X% dari harga
              </Text>
            </TouchableOpacity>
          </View>

          {/* Slider for Auto Calculation */}
          {!useManualPrice && (
            <View style={tw`mb-6`}>
              <View style={tw`flex-row justify-between items-center mb-4`}>
                <Text style={tw`text-gray-700 font-semibold`}>
                  Target {calculationType === "markup" ? "Markup" : "Margin"}
                </Text>
                <Text style={tw`text-primary-500 font-bold text-lg`}>
                  {targetPercent}%
                </Text>
              </View>
              <Slider
                value={parseFloat(targetPercent)}
                onValueChange={(value) => {
                  const percent = Math.round(value[0]);
                  setTargetPercent(percent.toString());
                }}
                minimumValue={calculationType === "margin" ? 10 : 20}
                maximumValue={calculationType === "margin" ? 95 : 300}
                step={5}
                minimumTrackTintColor={tw.color("primary-500")}
                maximumTrackTintColor={tw.color("gray-300")}
                thumbTintColor={tw.color("primary-500")}
                containerStyle={tw`h-10`}
              />

              <View style={tw`flex-row justify-between mt-2`}>
                <Text style={tw`text-xs text-gray-500`}>
                  {calculationType === "margin" ? "10%" : "20%"}
                </Text>
                <Text style={tw`text-xs text-gray-500`}>
                  {calculationType === "margin"
                    ? "Standar 30-50%"
                    : "Standar 50-100%"}
                </Text>
                <Text style={tw`text-xs text-gray-500`}>
                  {calculationType === "margin" ? "95%" : "300%"}
                </Text>
              </View>
            </View>
          )}

          {/* Manual Price Toggle */}
          <TouchableOpacity
            onPress={() => {
              setUseManualPrice(!useManualPrice);
              if (!useManualPrice) {
                setManualPrice(sellingPrice.toString());
              }
            }}
            style={[
              tw`h-12 rounded-xl flex-row items-center justify-center mb-6`,
              shadowStyles.soft,
              tw`bg-white border border-gray-200`,
            ]}
          >
            <Icon
              name={useManualPrice ? "check-circle" : "circle-outline"}
              size={20}
              color={
                useManualPrice ? tw.color("primary-500") : tw.color("gray-500")
              }
            />
            <Text style={tw`ml-2 text-gray-800 font-semibold`}>
              Input harga manual
            </Text>
          </TouchableOpacity>

          {/* Manual Price Input */}
          {useManualPrice && (
            <View style={tw`mb-6`}>
              <Text style={tw`text-gray-700 font-semibold mb-3`}>
                Harga Manual
              </Text>
              <View
                style={[
                  tw`h-14 rounded-2xl px-4 flex-row items-center`,
                  shadowStyles.soft,
                  tw`bg-white border border-gray-200`,
                ]}
              >
                <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                <RNTextInput
                  value={manualPrice}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[^0-9]/g, "");
                    setManualPrice(cleaned);
                  }}
                  keyboardType="numeric"
                  placeholder="15000"
                  placeholderTextColor={tw.color("gray-400")}
                  style={tw`flex-1 text-gray-800 text-lg`}
                />
              </View>

              {manualPrice && costPerUnit > 0 && (
                <View
                  style={tw`mt-4 bg-blue-50 rounded-xl p-3 border border-blue-100`}
                >
                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-sm text-gray-600`}>Markup:</Text>
                    <Text style={tw`text-sm font-semibold text-blue-600`}>
                      {businessCalculations
                        .calculateMarkup(
                          costPerUnit,
                          parseCurrency(manualPrice),
                        )
                        .toFixed(1)}
                      %
                    </Text>
                  </View>
                  <View style={tw`flex-row justify-between mt-1`}>
                    <Text style={tw`text-sm text-gray-600`}>Margin:</Text>
                    <Text style={tw`text-sm font-semibold text-blue-600`}>
                      {businessCalculations
                        .calculateMargin(
                          costPerUnit,
                          parseCurrency(manualPrice),
                        )
                        .toFixed(1)}
                      %
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Calculated Price */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-600 mb-2`}>Harga Jual per Unit</Text>
          <Text style={tw`text-4xl font-bold text-primary-500`}>
            Rp {formatCurrency(sellingPrice)}
          </Text>

          {/* Profit Breakdown */}
          <View
            style={[
              tw`mt-4 rounded-xl p-4`,
              shadowStyles.medium,
              tw`bg-white border border-gray-200`,
            ]}
          >
            <Text style={tw`text-gray-800 font-semibold mb-3`}>
              Analisis Profit
            </Text>

            <View style={tw`gap-2`}>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Modal per unit:</Text>
                <Text style={tw`text-gray-800`}>
                  Rp {formatCurrency(costPerUnit)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Harga jual:</Text>
                <Text style={tw`font-semibold text-primary-500`}>
                  Rp {formatCurrency(sellingPrice)}
                </Text>
              </View>

              <View style={tw`h-px bg-gray-300 my-2`} />

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700 font-semibold`}>
                  Untung per unit:
                </Text>
                <Text style={tw`font-bold text-success-500`}>
                  Rp {formatCurrency(profitPerUnit)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>
                  Total untung ({productionUnitCount} unit):
                </Text>
                <Text style={tw`font-bold text-success-600`}>
                  Rp {formatCurrency(totalProfit)}
                </Text>
              </View>
            </View>
          </View>

          <View style={tw`h-1 bg-primary-500/20 rounded-full mt-3`} />
        </View>

        {/* Margin Indicator */}
        <View style={tw`mb-6`}>
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <Text style={tw`text-gray-700 font-semibold`}>Margin</Text>
            <Text
              style={[
                tw`text-lg font-bold`,
                currentMargin >= 50
                  ? tw`text-success-500`
                  : currentMargin >= 30
                    ? tw`text-primary-500`
                    : tw`text-warning-500`,
              ]}
            >
              {currentMargin.toFixed(1)}%
            </Text>
          </View>

          <View style={tw`h-3 bg-gray-300 rounded-full overflow-hidden`}>
            <View
              style={[
                tw`h-full rounded-full`,
                {
                  width: `${Math.min(currentMargin, 100)}%`,
                  backgroundColor:
                    currentMargin >= 50
                      ? tw.color("success-500")
                      : currentMargin >= 30
                        ? tw.color("primary-500")
                        : tw.color("warning-500"),
                },
              ]}
            />
          </View>

          <View style={tw`flex-row justify-between mt-2`}>
            <Text style={tw`text-xs text-gray-500`}>Rugi</Text>
            <Text style={tw`text-xs text-gray-500`}>Minimal 30%</Text>
            <Text style={tw`text-xs text-gray-500`}>Optimal</Text>
          </View>
        </View>

        {/* Quick Recommendations - Minimalist */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-4 text-base`}>
            Rekomendasi Cepat
          </Text>
          <View style={tw`flex-row flex-wrap gap-3`}>
            {[
              {
                label: "Murah",
                percent: 30,
                type: "margin" as const,
                color: tw.color("blue-500"),
              },
              {
                label: "Standar",
                percent: 40,
                type: "margin" as const,
                color: tw.color("primary-500"),
              },
              {
                label: "Premium",
                percent: 60,
                type: "margin" as const,
                color: tw.color("success-500"),
              },
              {
                label: "Tinggi",
                percent: 100,
                type: "markup" as const,
                color: tw.color("warning-500"),
              },
            ].map((rec) => {
              const price =
                rec.type === "margin"
                  ? businessCalculations.calculateSellingPriceFromMargin(
                      costPerUnit,
                      rec.percent,
                    )
                  : businessCalculations.calculateSellingPriceFromMarkup(
                      costPerUnit,
                      rec.percent,
                    );

              const roundedPrice = Math.round(price / 100) * 100;

              return (
                <TouchableOpacity
                  key={rec.label}
                  onPress={() => {
                    setCalculationType(rec.type);
                    setTargetPercent(rec.percent.toString());
                    setUseManualPrice(false);

                    const newMargin = businessCalculations.calculateMargin(
                      costPerUnit,
                      roundedPrice,
                    );

                    setProduct((prev) => ({
                      ...prev,
                      sellingPrice: roundedPrice,
                      margin: newMargin,
                    }));
                  }}
                  style={[
                    tw`flex-1 min-w-[48%] rounded-xl p-4`,
                    shadowStyles.soft,
                    tw`bg-white border border-gray-100`,
                  ]}
                >
                  <View style={tw`flex-row items-center justify-between mb-1`}>
                    <Text style={tw`font-semibold text-gray-800`}>
                      {rec.label}
                    </Text>
                    <Text
                      style={tw`text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600`}
                    >
                      {rec.percent}%
                    </Text>
                  </View>

                  <Text
                    style={[
                      tw`text-xl font-bold mt-2 mb-1`,
                      { color: rec.color },
                    ]}
                  >
                    Rp {formatCurrency(roundedPrice)}
                  </Text>

                  <Text style={tw`text-xs text-gray-500`}>
                    {rec.type === "margin" ? "Margin" : "Markup"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Validation */}
        <View
          style={[
            tw`p-4 rounded-2xl`,
            shadowStyles.soft,
            tw`bg-white border border-gray-200`,
          ]}
        >
          <Text style={tw`text-gray-800 font-semibold mb-3`}>
            Validasi Harga
          </Text>

          <View style={tw`gap-2`}>
            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-sm text-gray-600`}>Profit per Unit:</Text>
              <Text style={tw`text-sm font-semibold text-success-500`}>
                Rp {formatCurrency(profitPerUnit)}
              </Text>
            </View>

            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-sm text-gray-600`}>Markup Aktual:</Text>
              <Text style={tw`text-sm font-semibold text-primary-500`}>
                {businessCalculations
                  .calculateMarkup(costPerUnit, sellingPrice)
                  .toFixed(1)}
                %
              </Text>
            </View>

            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-sm text-gray-600`}>Margin Aktual:</Text>
              <Text style={tw`text-sm font-semibold text-primary-500`}>
                {currentMargin.toFixed(1)}%
              </Text>
            </View>

            {currentMargin < 20 && (
              <View
                style={tw`mt-2 p-2 bg-warning-100 rounded-lg border border-warning-200`}
              >
                <Text style={tw`text-xs text-warning-800`}>
                  ⚠️ Margin di bawah 20% (profitabilitas rendah)
                </Text>
              </View>
            )}

            {currentMargin > 80 && (
              <View
                style={tw`mt-2 p-2 bg-warning-100 rounded-lg border border-warning-200`}
              >
                <Text style={tw`text-xs text-warning-800`}>
                  ⚠️ Margin di atas 80% (harga mungkin tidak kompetitif)
                </Text>
              </View>
            )}
          </View>
        </View>
      </RNAnimated.View>
    );
  };

  const renderStep4 = () => {
    const calculateBreakEven = () => {
      if (profitPerUnit <= 0) return Infinity;
      const monthlyFixedCost = totalProductionCost * 0.3;
      return Math.ceil(monthlyFixedCost / profitPerUnit);
    };

    const breakEvenPoint = calculateBreakEven();
    const monthlyRevenue = sellingPrice * (product.targetSales || 0);
    const monthlyProfit = profitPerUnit * (product.targetSales || 0);
    const dailyTarget = Math.ceil((product.targetSales || 0) / 30);

    return (
      <RNAnimated.View style={[tw`px-5`, { opacity: fadeAnim }]}>
        {/* Title */}
        <View style={tw`mb-4 mt-2`}>
          <Text style={tw`text-2xl font-bold text-gray-800 mb-1`}>
            Target Penjualan
          </Text>
          <Text style={tw`text-gray-500`}>
            Tetapkan target penjualan bulanan
          </Text>
        </View>

        {/* Target Input */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-3`}>
            Target Penjualan per Bulan
          </Text>

          <View style={tw`flex-row items-center gap-4 mb-4`}>
            <View
              style={[
                tw`flex-1 h-14 rounded-2xl px-4 flex-row items-center`,
                shadowStyles.soft,
                tw`bg-white border border-gray-200`,
              ]}
            >
              <RNTextInput
                value={(product.targetSales || 0).toString()}
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^0-9]/g, "");
                  const value = parseInt(cleaned) || 0;
                  setProduct({
                    ...product,
                    targetSales: Math.min(value, 99999),
                  });
                }}
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor={tw.color("gray-400")}
                style={tw`flex-1 text-gray-800 text-lg`}
              />
              <Text style={tw`text-gray-500`}>unit</Text>
            </View>

            <View style={tw`items-center`}>
              <View
                style={[
                  tw`w-14 h-14 rounded-full bg-blue-50 items-center justify-center`,
                  shadowStyles.soft,
                ]}
              >
                <Text style={tw`text-xl font-bold text-blue-500`}>
                  {dailyTarget}
                </Text>
              </View>
              <Text style={tw`text-gray-500 text-xs mt-1`}>per hari</Text>
            </View>
          </View>

          {/* Slider */}
          <Slider
            value={product.targetSales || 50}
            onValueChange={(value) =>
              setProduct({ ...product, targetSales: Math.round(value[0]) })
            }
            minimumValue={10}
            maximumValue={1000}
            step={10}
            minimumTrackTintColor={tw.color("primary-500")}
            maximumTrackTintColor={tw.color("gray-300")}
            thumbTintColor={tw.color("primary-500")}
            containerStyle={tw`h-10`}
          />

          <View style={tw`flex-row justify-between mt-2`}>
            <Text style={tw`text-xs text-gray-500`}>10 unit</Text>
            <Text style={tw`text-xs text-gray-500`}>Standar 100-300</Text>
            <Text style={tw`text-xs text-gray-500`}>1000 unit</Text>
          </View>
        </View>

        {/* Production Summary */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-4`}>
            Ringkasan Produksi
          </Text>

          <View
            style={[
              tw`rounded-xl p-5`,
              shadowStyles.medium,
              tw`bg-white border border-gray-200`,
            ]}
          >
            <View style={tw`gap-3`}>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Modal per Unit:</Text>
                <Text style={tw`text-gray-800`}>
                  Rp {formatCurrency(costPerUnit)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Unit yang Dibuat:</Text>
                <Text style={tw`text-blue-500`}>
                  {productionUnitCount} unit
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Total Modal:</Text>
                <Text style={tw`text-blue-600`}>
                  Rp {formatCurrency(totalProductionCost)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Harga Jual per Unit:</Text>
                <Text style={tw`text-primary-500`}>
                  Rp {formatCurrency(sellingPrice)}
                </Text>
              </View>

              <View style={tw`h-px bg-gray-300 my-2`} />

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700 font-semibold`}>
                  Untung per Unit:
                </Text>
                <Text style={tw`font-bold text-success-500`}>
                  Rp {formatCurrency(profitPerUnit)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Margin:</Text>
                <Text style={tw`font-semibold text-primary-500`}>
                  {currentMargin.toFixed(1)}%
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Monthly Projection */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-gray-700 font-semibold mb-4`}>
            Proyeksi Bulanan
          </Text>

          <View
            style={[
              tw`rounded-xl p-5`,
              shadowStyles.soft,
              tw`bg-primary-50 border border-primary-100`,
            ]}
          >
            <View style={tw`flex-row justify-between mb-3`}>
              <Text style={tw`text-gray-700`}>Target Penjualan:</Text>
              <Text style={tw`font-bold text-gray-800`}>
                {product.targetSales} unit
              </Text>
            </View>

            <View style={tw`flex-row justify-between mb-3`}>
              <Text style={tw`text-gray-700`}>Pendapatan:</Text>
              <Text style={tw`font-bold text-gray-800`}>
                Rp {formatCurrency(monthlyRevenue)}
              </Text>
            </View>

            <View style={tw`flex-row justify-between mb-3`}>
              <Text style={tw`text-gray-700`}>Total Modal Terpakai:</Text>
              <Text style={tw`text-gray-800`}>
                Rp {formatCurrency(costPerUnit * (product.targetSales || 0))}
              </Text>
            </View>

            <View style={tw`h-px bg-gray-300 my-2`} />

            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-gray-700 font-semibold`}>
                Profit Bersih:
              </Text>
              <Text style={tw`font-bold text-success-500 text-lg`}>
                Rp {formatCurrency(monthlyProfit)}
              </Text>
            </View>
          </View>
        </View>

        {/* ROI */}
        <View style={tw`mb-6`}>
          <View
            style={[
              tw`rounded-xl p-5`,
              shadowStyles.soft,
              tw`bg-blue-50 border border-blue-100`,
            ]}
          >
            <View style={tw`flex-row items-center mb-3`}>
              <Icon
                name="chart-line"
                size={20}
                color={tw.color("blue-600")}
                style={tw`mr-3`}
              />
              <Text style={tw`font-bold text-gray-800`}>
                Return on Investment (ROI)
              </Text>
            </View>

            <View style={tw`flex-row justify-between items-center mb-2`}>
              <Text style={tw`text-gray-700`}>ROI Bulanan:</Text>
              <Text style={tw`text-xl font-bold text-blue-600`}>
                {(
                  (monthlyProfit / (costPerUnit * (product.targetSales || 1))) *
                  100
                ).toFixed(1)}
                %
              </Text>
            </View>

            <Text style={tw`text-sm text-gray-600`}>
              ROI menunjukkan efisiensi investasi Anda. Semakin tinggi ROI,
              semakin baik bisnis Anda.
            </Text>
          </View>
        </View>

        {/* Break Even Analysis */}
        <View style={tw`mb-6`}>
          <View
            style={[
              tw`rounded-xl p-5`,
              shadowStyles.soft,
              tw`bg-success-50 border border-success-100`,
            ]}
          >
            <View style={tw`flex-row items-center mb-2`}>
              <Icon
                name="chart-line"
                size={20}
                color={tw.color("success-600")}
                style={tw`mr-3`}
              />
              <Text style={tw`font-bold text-gray-800`}>
                Break Even Point (BEP)
              </Text>
            </View>

            <Text style={tw`text-gray-700 mb-3`}>
              {breakEvenPoint === Infinity
                ? "Tidak akan mencapai BEP dengan profit negatif"
                : `Butuh jual ${breakEvenPoint} unit untuk balik modal`}
            </Text>

            {breakEvenPoint !== Infinity && breakEvenPoint > 0 && (
              <View style={tw`mt-4`}>
                <View style={tw`flex-row justify-between mb-1`}>
                  <Text style={tw`text-sm text-gray-600`}>
                    Progress menuju BEP:
                  </Text>
                  <Text style={tw`text-sm font-semibold text-success-600`}>
                    {Math.min(
                      100,
                      Math.round(
                        ((product.targetSales || 0) / breakEvenPoint) * 100,
                      ),
                    )}
                    %
                  </Text>
                </View>

                <View style={tw`h-2 bg-gray-300 rounded-full overflow-hidden`}>
                  <View
                    style={{
                      width: `${Math.min(100, ((product.targetSales || 0) / breakEvenPoint) * 100)}%`,
                      height: "100%",
                      backgroundColor:
                        (product.targetSales || 0) >= breakEvenPoint
                          ? tw.color("success-500")!
                          : tw.color("warning-500")!,
                    }}
                  />
                </View>

                <Text style={tw`text-xs text-gray-500 mt-1`}>
                  {(product.targetSales || 0) >= breakEvenPoint
                    ? "✅ Sudah melebihi BEP (profit pasti)"
                    : `Butuh ${breakEvenPoint - (product.targetSales || 0)} unit lagi untuk BEP`}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Profitability Analysis */}
        <View style={tw`mb-6`}>
          <View
            style={[
              tw`rounded-xl p-5`,
              shadowStyles.soft,
              tw`bg-yellow-50 border border-yellow-100`,
            ]}
          >
            <Text style={tw`font-bold text-gray-800 mb-3`}>
              Analisis Profitabilitas
            </Text>

            <View style={tw`gap-3`}>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Profit per Unit:</Text>
                <Text style={tw`font-semibold text-success-500`}>
                  Rp {formatCurrency(profitPerUnit)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Profit Margin:</Text>
                <Text style={tw`font-semibold text-success-500`}>
                  {currentMargin.toFixed(1)}%
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-700`}>Payback Period:</Text>
                <Text style={tw`font-semibold text-success-500`}>
                  {breakEvenPoint === Infinity
                    ? "∞"
                    : `${Math.ceil(breakEvenPoint / 30)} hari`}
                </Text>
              </View>

              {/* Status */}
              <View
                style={[
                  tw`mt-4 p-3 rounded-lg`,
                  profitPerUnit <= 0
                    ? tw`bg-red-100 border border-red-200`
                    : currentMargin < 20
                      ? tw`bg-yellow-100 border border-yellow-200`
                      : currentMargin >= 50
                        ? tw`bg-success-100 border border-success-200`
                        : tw`bg-blue-100 border border-blue-200`,
                ]}
              >
                <Text
                  style={[
                    tw`text-center font-semibold`,
                    profitPerUnit <= 0
                      ? tw`text-red-800`
                      : currentMargin < 20
                        ? tw`text-yellow-800`
                        : currentMargin >= 50
                          ? tw`text-success-800`
                          : tw`text-blue-800`,
                  ]}
                >
                  {profitPerUnit <= 0
                    ? "⚠️ RUGI - Periksa harga jual"
                    : currentMargin < 20
                      ? "📊 RENDAH - Margin perlu ditingkatkan"
                      : currentMargin >= 50
                        ? "✅ OPTIMAL - Profitabilitas baik"
                        : "📈 BAIK - Profitabilitas standar"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Final Notes */}
        <View
          style={[
            tw`rounded-xl p-4`,
            shadowStyles.soft,
            tw`bg-white border border-gray-200`,
          ]}
        >
          <Text style={tw`text-gray-800 font-semibold mb-2`}>
            📝 Catatan Penting:
          </Text>
          <Text style={tw`text-gray-700 text-sm`}>
            • Simpan perhitungan ini untuk referensi{"\n"}• Evaluasi harga jual
            secara berkala{"\n"}• Pertimbangkan biaya tak terduga (10-20% dari
            total biaya){"\n"}• Monitor persaingan harga di pasar
          </Text>
        </View>
      </RNAnimated.View>
    );
  };

  // === MODAL CUSTOM CATEGORY ===
  const renderCategoryModal = () => (
    <Portal>
      <Modal
        visible={showCategoryModal}
        onDismiss={() => setShowCategoryModal(false)}
        contentContainerStyle={[
          tw`bg-white mx-5 p-6 rounded-3xl`,
          shadowStyles.hard,
        ]}
      >
        <Text style={tw`text-xl font-bold text-gray-800 mb-4`}>
          Tambah Kategori Baru
        </Text>
        <View
          style={[
            tw`h-14 rounded-xl px-4 flex-row items-center mb-4`,
            shadowStyles.soft,
            tw`bg-white border border-gray-200`,
          ]}
        >
          <RNTextInput
            value={customCategory}
            onChangeText={setCustomCategory}
            placeholder="Contoh: Kue Tradisional"
            placeholderTextColor={tw.color("gray-400")}
            style={tw`flex-1 text-gray-800`}
            maxLength={50}
          />
        </View>
        <View style={tw`flex-row gap-3`}>
          <TouchableOpacity
            onPress={() => setShowCategoryModal(false)}
            style={[
              tw`flex-1 h-12 rounded-xl items-center justify-center`,
              shadowStyles.soft,
              tw`bg-white border border-gray-200`,
            ]}
          >
            <Text style={tw`text-gray-800 font-semibold`}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              if (customCategory.trim()) {
                setProduct({ ...product, category: customCategory.trim() });
                setShowCategoryModal(false);
                setCustomCategory("");
              }
            }}
            style={[
              tw`flex-1 h-12 rounded-xl items-center justify-center`,
              shadowStyles.medium,
              tw`bg-primary-500`,
            ]}
          >
            <Text style={tw`text-white font-semibold`}>Simpan</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </Portal>
  );

  // === STEP TITLES ===
  const getStepTitle = () => {
    switch (step) {
      case 1:
        return "Detail Produk";
      case 2:
        return "Rencana Produksi";
      case 3:
        return "Harga Jual";
      case 4:
        return "Target Penjualan";
      default:
        return "Tambah Produk";
    }
  };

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
                {getStepTitle()}
              </Text>
              <Text style={tw`text-primary-100 text-sm`}>
                Langkah {step} dari 4
              </Text>
            </View>

            <TouchableOpacity
              onPress={resetForm}
              style={tw`w-10 h-10 rounded-full bg-white/20 items-center justify-center`}
            >
              <Icon name="refresh" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {/* Step Indicator */}
          <View style={tw`flex-row gap-1`}>
            {[1, 2, 3, 4].map((s) => (
              <View
                key={s}
                style={tw`flex-1 h-2 rounded-full ${
                  s <= step ? "bg-white" : "bg-white/40"
                }`}
              />
            ))}
          </View>
        </LinearGradient>

        {/* Content */}
        <ScrollView
          style={tw`flex-1`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={tw`pb-32`}
        >
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </ScrollView>

        {/* Fixed Bottom Navigation */}
        <View
          style={tw`absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-5 py-5`}
        >
          <View style={tw`flex-row gap-3`}>
            {step > 1 && (
              <TouchableOpacity
                onPress={handlePrevStep}
                style={[
                  tw`flex-1 h-12 rounded-xl items-center justify-center`,
                  shadowStyles.soft,
                  tw`bg-white border border-gray-200`,
                ]}
              >
                <Text style={tw`text-gray-800 font-semibold`}>Kembali</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={step < 4 ? handleNextStep : handleSaveProduct}
              style={[
                tw`flex-1 h-12 rounded-xl items-center justify-center`,
                shadowStyles.medium,
                loading ||
                (step === 1 &&
                  (!product.name?.trim() || product.name.trim().length < 2)) ||
                (step === 2 &&
                  (costPerUnit <= 0 || productionUnitCount <= 0)) ||
                (step === 3 &&
                  (sellingPrice <= 0 || sellingPrice <= costPerUnit))
                  ? tw`bg-primary-300`
                  : tw`bg-primary-500`,
              ]}
              disabled={
                loading ||
                (step === 1 &&
                  (!product.name?.trim() || product.name.trim().length < 2)) ||
                (step === 2 &&
                  (costPerUnit <= 0 || productionUnitCount <= 0)) ||
                (step === 3 &&
                  (sellingPrice <= 0 || sellingPrice <= costPerUnit))
              }
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <View style={tw`flex-row items-center`}>
                  <Text style={tw`text-white font-semibold mr-2`}>
                    {step < 4 ? "Lanjut" : "Simpan Produk"}
                  </Text>
                  <Icon
                    name={step < 4 ? "arrow-right" : "check-circle"}
                    size={20}
                    color="white"
                  />
                </View>
              )}
            </TouchableOpacity>
          </View>

          {step === 3 && sellingPrice <= costPerUnit && (
            <Text style={tw`text-red-500 text-xs text-center mt-2`}>
              ⚠️ Harga jual harus lebih besar dari modal
            </Text>
          )}
        </View>

        {renderCategoryModal()}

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
